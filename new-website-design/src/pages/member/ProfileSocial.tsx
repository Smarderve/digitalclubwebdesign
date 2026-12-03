import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Search, Users, X } from '../../components/ui/icons'
import { useAuth } from '../../context/AuthContext'
import { memberApi, type FollowRequest, type SocialMember } from '../../lib/memberApi'
import { ApiError } from '../../lib/api'
import { MemberRow } from '../../features/social/MemberRow'
import type { MemberSearchItem } from '../../features/social/types'
import { Button, ButtonLink, Card, CardBody, CardHeader, EmptyState, Pagination, Segmented } from '../../components/ui'
import { useToast } from '../../context/ToastContext'

const PAGE_SIZE = 8

function publicSlug(member: SocialMember) {
  const base = member.display_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'member'
  return `${base}-${member.member_id}`
}

function toSearchItem(member: SocialMember): MemberSearchItem {
  return {
    memberId: member.member_id,
    username: publicSlug(member),
    publicSlug: publicSlug(member),
    displayName: member.display_name,
    tagline: [member.course, member.year].filter(Boolean).join(' · ') || null,
    skills: [],
    isPrivate: false,
    relationship: 'none',
    countsVisible: true,
    followers: null,
    avatarUrl: member.avatar_url,
    avatar: member.avatar,
  }
}

export function ProfileSocial() {
  const { user } = useAuth()
  const { push } = useToast()
  const [view, setView] = useState<'followers' | 'following' | 'requests'>('followers')
  const [page, setPage] = useState(1)
  const [followers, setFollowers] = useState<SocialMember[]>([])
  const [following, setFollowing] = useState<SocialMember[]>([])
  const [requests, setRequests] = useState<FollowRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function reload() {
    setLoading(true)
    try {
      const [nextFollowers, nextFollowing, nextRequests] = await Promise.all([
        memberApi.followers(),
        memberApi.following(),
        memberApi.followRequests(),
      ])
      setFollowers(nextFollowers)
      setFollowing(nextFollowing)
      setRequests(nextRequests)
      setError(null)
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'Could not load social activity.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user) void reload()
  }, [user])

  if (!user) return null
  if (loading) return <p className="pt-5 text-[0.8125rem] text-ink-500" role="status">Loading social activity…</p>
  if (error) return <p className="pt-5 text-[0.8125rem] text-danger-700">{error}</p>

  const members = view === 'followers' ? followers : following
  const show = (next: typeof view) => { setView(next); setPage(1) }

  async function decide(request: FollowRequest, accept: boolean) {
    try {
      if (accept) await memberApi.acceptFollowRequest(request.id)
      else await memberApi.declineFollowRequest(request.id)
      push({ tone: accept ? 'success' : 'info', title: accept ? `${request.member.display_name} now follows you.` : 'Request declined' })
      await reload()
    } catch (cause) {
      push({ tone: 'error', title: 'Request not updated', description: cause instanceof Error ? cause.message : 'Try again.' })
    }
  }

  return (
    <div className="space-y-5 pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Social lists" value={view} onChange={(value) => show(value as typeof view)} options={[
          { value: 'followers', label: 'Followers', count: followers.length },
          { value: 'following', label: 'Following', count: following.length },
          { value: 'requests', label: 'Requests', count: requests.length },
        ]} />
        <p className="text-[0.75rem] text-ink-500">These lists are loaded from your authenticated club account.</p>
      </div>

      {view === 'requests' ? (
        <Card>
          <CardHeader title="Requests to follow you" description="Approve to add a follower, or decline without creating a relationship." action={<span className="text-[0.75rem] tabular text-ink-400">{requests.length}</span>} />
          {requests.length ? <ul className="divide-y divide-line">{requests.map((request) => (
            <li key={request.id} className="px-5 py-3">
              <MemberRow member={toSearchItem(request.member)} />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button size="sm" iconLeft={<Check className="h-3 w-3" />} onClick={() => void decide(request, true)}>Approve</Button>
                <Button size="sm" variant="outline" iconLeft={<X className="h-3 w-3" />} onClick={() => void decide(request, false)}>Decline</Button>
                <Link to={`/members/${publicSlug(request.member)}`} className="text-[0.75rem] font-medium text-brand-800 hover:underline">Open profile</Link>
              </div>
            </li>
          ))}</ul> : <EmptyState compact className="m-5" icon={<Users className="h-4 w-4" aria-hidden />} title="No pending requests" description="Requests to follow your private profile appear here." />}
        </Card>
      ) : (
        <Card>
          <CardHeader title={view === 'followers' ? 'Your followers' : 'Members you follow'} description={view === 'followers' ? 'Removing a follower ends their access to your protected profile information.' : 'Unfollow a member to stop seeing their protected profile information.'} action={<span className="inline-flex items-center gap-1.5 text-[0.75rem] text-ink-400"><Search className="h-3.5 w-3.5" aria-hidden /><Link to="/member" className="font-medium text-brand-800 hover:underline">Search members</Link></span>} />
          <CardBody><MemberList kind={view} members={members} page={page} onPage={setPage} /></CardBody>
        </Card>
      )}

      <Card><CardBody className="flex flex-wrap items-center justify-between gap-3"><p className="text-[0.75rem] leading-5 text-ink-500">Follow request notifications are not generated by the current Flask social API.</p><ButtonLink to="/member/notifications" size="sm" variant="outline">Open notifications</ButtonLink></CardBody></Card>
    </div>
  )
}

function MemberList({ kind, members, page, onPage }: { kind: 'followers' | 'following'; members: SocialMember[]; page: number; onPage: (page: number) => void }) {
  const pageCount = Math.max(1, Math.ceil(members.length / PAGE_SIZE))
  const current = Math.min(page, pageCount)
  const visible = members.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  if (!members.length) return <EmptyState compact icon={<Users className="h-4 w-4" aria-hidden />} title={kind === 'followers' ? 'No followers yet' : 'You are not following anyone yet'} description={kind === 'followers' ? 'When another member follows you they appear here.' : 'Use member search in the dashboard header to find members.'} />
  return <><ul className="divide-y divide-line">{visible.map((member) => <li key={member.member_id}><MemberRow member={toSearchItem(member)} /></li>)}</ul><div className="mt-4"><Pagination page={current} pageCount={pageCount} onChange={onPage} totalLabel={`${members.length} ${members.length === 1 ? 'member' : 'members'}`} /></div></>
}

export default ProfileSocial
