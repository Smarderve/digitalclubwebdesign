import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, BookOpenCheck, CalendarDays, Crown, Flame, Medal, Trophy, Users } from '../../components/ui/icons'
import { memberApi } from '../../lib/memberApi'
import { useMemberData } from '../../lib/useMemberData'
import { ErrorBlock } from '../../components/app/DataState'
import { DashboardSkeleton } from '../../components/app/LoadingStates'
import { PageHeader } from '../../components/app/primitives'
import { Card, CardBody, Progress, StatusBadge } from '../../components/ui'
import { ButtonLink } from '../../components/ui/button'
import { formatDate, formatDayMonth } from '../../lib/utils'
import { CTF_REGISTER_URL, nextEventWithCtf } from '../../lib/ctfCompetition'

export function MemberDashboard() {
  const { data, loading, error, reload } = useMemberData(
    () =>
      Promise.all([memberApi.dashboard(), memberApi.timetable(), memberApi.competitions('weekly')]).then(
        ([dashboard, timetable, weekly]) => ({ dashboard, timetable, weekly }),
      ),
    [],
  )

  if (loading && !data) {
    return (
      <>
        <PageHeader title="Dashboard" description="Your club activity at a glance." />
        <DashboardSkeleton />
      </>
    )
  }

  if (error || !data) {
    return (
      <>
        <PageHeader title="Dashboard" description="Your club activity at a glance." />
        <ErrorBlock
          message={error ?? 'Your dashboard could not be loaded. Please try again.'}
          onRetry={reload}
        />
      </>
    )
  }

  const { dashboard, timetable, weekly } = data
  const activeQuiz = dashboard.active_quiz
  const nextEvent = nextEventWithCtf(dashboard.next_event)
  const openCompetition = weekly.active[0]
  const sessions = timetable.days.flatMap((day) => day.sessions).slice(0, 3)
  const membershipActive = dashboard.membership.state === 'valid'

  return (
    <>
      <PageHeader
        title={`Welcome back, ${dashboard.greeting_name}`}
        actions={
          <>
            <ButtonLink to="/member/competitions" variant="outline" size="sm" iconLeft={<Trophy className="h-3.5 w-3.5" />}>
              Competitions
            </ButtonLink>
            <ButtonLink to="/member/learning" size="sm" iconLeft={<BookOpenCheck className="h-3.5 w-3.5" />}>
              Learning Hub
            </ButtonLink>
          </>
        }
      />

      {/* The single points-and-rank summary. Detailed standings live in Rankings. */}
      <Card className="mt-5" data-reveal>
        <CardBody>
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
            <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
              <div>
                <p className="flex items-center gap-1.5 text-[0.75rem] text-ink-500">
                  <Flame className="h-3.5 w-3.5 text-brand-700" aria-hidden />
                  Club points
                </p>
                <p className="mt-1 text-[2rem] font-semibold leading-none tabular tracking-tight text-ink-950">
                  {dashboard.points}
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-[0.75rem] text-ink-500">
                  <Medal className="h-3.5 w-3.5 text-ink-400" aria-hidden />
                  Club rank
                </p>
                <p className="mt-1 text-[2rem] font-semibold leading-none tabular tracking-tight text-ink-950">
                  #{dashboard.rank}
                </p>
                <p className="mt-1 text-[0.6875rem] text-ink-400">
                  {dashboard.tier ? dashboard.tier.name : 'No tier yet'}
                </p>
              </div>
            </div>
            <Link
              to="/member/rankings"
              className="inline-flex items-center gap-1 text-[0.75rem] font-semibold text-brand-800 hover:underline"
            >
              View club rankings
              <ArrowUpRight className="h-3 w-3" aria-hidden />
            </Link>
          </div>
          <div className="mt-4 max-w-[440px]">
            {dashboard.next_tier ? (
              <Progress
                value={dashboard.points}
                max={dashboard.next_tier.points_required}
                label={`Next tier ${dashboard.next_tier.name} at ${dashboard.next_tier.points_required} points`}
              />
            ) : (
              <p className="text-[0.75rem] text-ink-500">You have reached the highest club tier.</p>
            )}
          </div>
        </CardBody>
      </Card>

      <div data-reveal-group className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1.45fr_0.9fr]">
        <div className="min-w-0">
          {/* Each block is a separate decision, so they share one panel and are
              separated by rules instead of stacking a card per block. */}
          <Card>
            <div className="px-5 pb-1 pt-4">
              <h2 className="text-[0.875rem] font-semibold text-ink-950">Next up</h2>
            </div>
            <div className="divide-y divide-line">
              {activeQuiz ? (
                <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                  <div className="flex gap-3">
                    <BookOpenCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" aria-hidden />
                    <div>
                      <p className="text-[0.8125rem] font-semibold text-ink-900">{activeQuiz.title}</p>
                      <p className="mt-0.5 text-[0.75rem] text-ink-500">
                        {activeQuiz.topic ?? 'Warmup quiz'} · {activeQuiz.duration_minutes} minutes
                        {activeQuiz.scheduled_start_at
                          ? ` · opened ${formatDate(activeQuiz.scheduled_start_at)}`
                          : ''}
                      </p>
                    </div>
                  </div>
                  <ButtonLink
                    to={`/member/quizzes/${activeQuiz.id}`}
                    size="sm"
                    variant="outline"
                    iconRight={<ArrowRight className="h-3.5 w-3.5" />}
                  >
                    Open warmup
                  </ButtonLink>
                </div>
              ) : (
                <div className="px-5 py-4 text-[0.75rem] text-ink-500">
                  No warmup quiz is open for you right now.
                </div>
              )}

              {nextEvent ? (
                <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                  <div className="flex gap-3">
                    <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-ink-600" aria-hidden />
                    <div>
                      <p className="text-[0.8125rem] font-semibold text-ink-900">{nextEvent.title}</p>
                      <p className="mt-0.5 text-[0.75rem] text-ink-500">
                        {formatDate(nextEvent.starts_at, {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        {nextEvent.venue ? ` · ${nextEvent.venue}` : ''}
                      </p>
                    </div>
                  </div>
                  {nextEvent.isCtf ? (
                    <ButtonLink
                      href={CTF_REGISTER_URL}
                      size="sm"
                      variant="ghost"
                      iconRight={<ArrowRight className="h-3.5 w-3.5" />}
                    >
                      Register
                    </ButtonLink>
                  ) : (
                    <ButtonLink
                      to="/member/events"
                      size="sm"
                      variant="ghost"
                      iconRight={<ArrowRight className="h-3.5 w-3.5" />}
                    >
                      View event
                    </ButtonLink>
                  )}
                </div>
              ) : (
                <div className="px-5 py-4 text-[0.75rem] text-ink-500">
                  No member events are scheduled right now.
                </div>
              )}
            </div>
            <div className="border-t border-line px-5 pb-1 pt-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-[0.875rem] font-semibold text-ink-950">
                    {timetable.week ? `This week · ${timetable.week.title}` : 'This week'}
                  </h2>
                  <p className="mt-0.5 text-[0.75rem] text-ink-500">
                    {timetable.week
                      ? `${formatDayMonth(timetable.week.week_start ?? '')}–${formatDayMonth(timetable.week.week_end ?? '')}`
                      : 'No session week has been published yet.'}
                  </p>
                </div>
                <Link to="/member/sessions/timetable" className="text-[0.75rem] font-medium text-brand-800 hover:underline">
                  Full timetable
                </Link>
              </div>
            </div>
            {sessions.length ? (
              <div className="divide-y divide-line">
                {sessions.map((session) => (
                  <div
                    key={session.id}
                    className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-baseline gap-3">
                      <span className="w-[52px] shrink-0 text-[0.6875rem] font-semibold uppercase tracking-[0.06em] text-ink-400">
                        {formatDate(session.date, { weekday: 'short' })}
                      </span>
                      <div>
                        <p className="text-[0.8125rem] font-medium text-ink-900">{session.topic}</p>
                        <p className="text-[0.6875rem] text-ink-500">
                          {session.start_time ? formatDate(session.start_time, { hour: '2-digit', minute: '2-digit' }) : '—'}
                          {session.end_time ? `–${formatDate(session.end_time, { hour: '2-digit', minute: '2-digit' })}` : ''}
                          {session.location ? ` · ${session.location}` : ''} · {session.instructor.display_name}
                        </p>
                      </div>
                    </div>
                    <span className="self-start text-[0.6875rem] text-ink-400">
                      {session.category ?? session.mode ?? 'Session'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-5 py-6 text-[0.75rem] text-ink-500">
                The published timetable has no sessions to show yet.
              </div>
            )}
            <div className="border-t border-line px-5 py-3">
              <Link
                to="/member/sessions/instructors"
                className="inline-flex items-center gap-1.5 text-[0.75rem] text-ink-500 hover:text-brand-800"
              >
                <Users className="h-3.5 w-3.5" aria-hidden />
                See session instructors
              </Link>
            </div>
            {openCompetition ? (
              <div className="border-t border-line px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-[0.875rem] font-semibold text-ink-950">Active competition</h2>
                    <p className="mt-0.5 text-[0.75rem] text-ink-500">
                      {`${openCompetition.frequency === 'weekly' ? 'Weekly' : 'Monthly'} · Level ${openCompetition.level}${openCompetition.category ? ` · ${openCompetition.category}` : ''}`}
                    </p>
                  </div>
                  <StatusBadge status={openCompetition.status} />
                </div>
                <div className="space-y-3 pt-3">
                <p className="text-[0.9375rem] font-semibold text-ink-950">{openCompetition.title}</p>
                {openCompetition.reasons.length ? (
                  <p className="text-[0.8125rem] leading-6 text-ink-600">{openCompetition.reasons[0]}</p>
                ) : null}
                <p className="text-[0.6875rem] text-ink-400">
                  Closes {formatDate(openCompetition.ends_at)} · {openCompetition.submission_type}
                  {openCompetition.enrolled ? ' · enrolled' : ' · not enrolled yet'}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <ButtonLink to={`/member/competitions/${openCompetition.id}`} size="sm" variant="outline">
                    View brief
                  </ButtonLink>
                  {openCompetition.leaderboard_available ? (
                    <ButtonLink to={`/member/competitions/${openCompetition.id}/leaderboard`} size="sm" variant="ghost">
                      Leaderboard
                    </ButtonLink>
                  ) : null}
                  <Link
                    to="/member/competitions"
                    className="inline-flex items-center gap-1 self-center text-[0.75rem] font-medium text-brand-800 hover:underline"
                  >
                    All competitions
                    <ArrowRight className="h-3 w-3" aria-hidden />
                  </Link>
                </div>
                </div>
              </div>
            ) : null}
          </Card>
        </div>

        <div className="min-w-0">
          <Card>
            <div className="flex items-center justify-between gap-2 px-5 pb-1 pt-4">
              <h2 className="text-[0.875rem] font-semibold text-ink-950">Recent rewards</h2>
              <Link to="/member/rankings/points-transactions" className="text-[0.75rem] font-medium text-brand-800 hover:underline">
                History
              </Link>
            </div>
            <div className="divide-y divide-line">
              {dashboard.recent_rewards.length ? (
                dashboard.recent_rewards.slice(0, 4).map((reward) => (
                  <div key={reward.id} className="flex items-start justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[0.75rem] font-medium text-ink-800">{reward.reason}</p>
                      <p className="mt-0.5 text-[0.625rem] text-ink-400">
                        {reward.type} · {formatDate(reward.awarded_at)}
                      </p>
                    </div>
                    <span className="shrink-0 text-[0.75rem] font-semibold tabular text-brand-700">
                      {reward.points > 0 ? '+' : ''}
                      {reward.points}
                    </span>
                  </div>
                ))
              ) : (
                <p className="px-5 py-4 text-[0.75rem] text-ink-500">No points have been awarded yet.</p>
              )}
            </div>
            <div className="border-t border-line px-5 py-4">
              <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[0.8125rem] font-semibold text-ink-900">Profile completion</p>
                <span className="text-[0.75rem] font-medium tabular text-ink-600">
                  {dashboard.profile_completion.percent}%
                </span>
              </div>
              <Progress value={dashboard.profile_completion.percent} />
              <p className="text-[0.75rem] leading-5 text-ink-500">
                {dashboard.profile_completion.missing_fields.length
                  ? `Add ${dashboard.profile_completion.missing_fields.join(', ')} to complete your profile.`
                  : 'Every required profile field is filled in.'}
              </p>
              <ButtonLink to="/member/edit-profile" variant="outline" size="sm" className="w-full">
                {dashboard.profile_completion.required ? 'Complete profile' : 'Edit profile'}
              </ButtonLink>
              </div>
            </div>

            <div className="border-t border-line px-5 py-4">
              <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Users className="h-3.5 w-3.5 text-ink-400" aria-hidden />
                <p className="text-[0.8125rem] font-semibold text-ink-900">
                  {dashboard.team ? dashboard.team.name : 'No team yet'}
                </p>
                {dashboard.team ? <span className="text-[0.6875rem] text-ink-400">{dashboard.team.members_count} members</span> : null}
              </div>
              <p className="text-[0.6875rem] text-ink-500">
                {dashboard.team
                  ? dashboard.team.is_leader
                    ? 'You lead this team.'
                    : 'You are a member of this team.'
                  : 'Join an open team to take part in team competitions.'}
              </p>
              <Link
                to="/member/teams"
                className="inline-flex items-center gap-1 text-[0.6875rem] font-semibold text-brand-800 hover:underline"
              >
                Open team hub
                <ArrowRight className="h-3 w-3" aria-hidden />
              </Link>
              </div>
            </div>

            <div className="border-t border-line px-5 py-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-[0.8125rem] font-semibold text-ink-900">
                  <Crown className={membershipActive ? 'h-3.5 w-3.5 text-brand-700' : 'h-3.5 w-3.5 text-ink-400'} aria-hidden />
                  Membership
                </p>
                <span className="text-[0.75rem] font-medium text-ink-600">{membershipActive ? 'Premium' : 'Free'}</span>
              </div>
              {membershipActive ? (
                <p className="text-[0.75rem] leading-5 text-ink-500">
                  Digital Club Premium is active
                  {dashboard.membership.valid_until ? ` through ${formatDate(dashboard.membership.valid_until)}` : ''}.
                </p>
              ) : (
                <p className="text-[0.75rem] leading-5 text-ink-500">
                  You are on Free membership. Premium adds the full Learning Hub, premium workshops, guided projects
                  and advanced analytics for TSh 10,000 per semester.
                </p>
              )}
              {dashboard.membership.payment_pending ? (
                <p className="text-[0.6875rem] font-medium text-warning">A payment is waiting for club verification.</p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <ButtonLink to="/member/membership" variant={membershipActive ? 'outline' : 'primary'} size="sm" className="flex-1">
                  {membershipActive ? 'Manage membership' : 'Compare plans'}
                </ButtonLink>
                <ButtonLink to="/member/digital-id" variant="ghost" size="sm" className="flex-1">
                  Digital ID
                </ButtonLink>
              </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </>
  )
}

export default MemberDashboard
