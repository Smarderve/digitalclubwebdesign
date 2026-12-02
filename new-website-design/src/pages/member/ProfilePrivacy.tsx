import { useEffect, useState } from 'react'
import { Eye, Globe, LockKeyhole, Search, ShieldCheck } from '../../components/ui/icons'
import { useAuth } from '../../context/AuthContext'
import { ApiError } from '../../lib/api'
import { memberApi, type PrivacySection, type PrivacySettings, type SelfProfile, type SocialMember } from '../../lib/memberApi'
import { Alert, Badge, Button, ButtonLink, Card, CardBody, CardHeader, RadioCard, Switch } from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { formatDate } from '../../lib/utils'

const SECTIONS: { key: PrivacySection; label: string; description: string }[] = [
  { key: 'bio', label: 'Biography', description: 'Your short introduction and tagline.' },
  { key: 'skills', label: 'Skills', description: 'Skills derived from your published projects.' },
  { key: 'interests', label: 'Interests', description: 'Technical interests listed on your profile.' },
  { key: 'links', label: 'Social links', description: 'GitHub and LinkedIn links.' },
  { key: 'projects', label: 'Projects', description: 'Projects attached to your public profile.' },
  { key: 'achievements', label: 'Achievements', description: 'Published trophies and recognition.' },
]

function publicSlug(profile: SelfProfile) {
  const base = profile.full_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'member'
  return `${base}-${profile.id}`
}

export function ProfilePrivacy() {
  const { user } = useAuth()
  const { push } = useToast()
  const [profile, setProfile] = useState<SelfProfile | null>(null)
  const [blocked, setBlocked] = useState<SocialMember[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    let cancelled = false
    Promise.all([memberApi.profile(), memberApi.blocks()]).then(
      ([nextProfile, nextBlocked]) => {
        if (!cancelled) {
          setProfile(nextProfile)
          setBlocked(nextBlocked)
          setError(null)
        }
      },
      (cause) => { if (!cancelled) setError(cause instanceof Error ? cause.message : 'Could not load privacy settings.') },
    ).finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [user])

  if (!user) return <p className="pt-5 text-[0.8125rem] text-ink-500">Sign in to manage profile privacy.</p>
  if (loading) return <p className="pt-5 text-[0.8125rem] text-ink-500" role="status">Loading privacy settings…</p>
  if (error || !profile) return <p className="pt-5 text-[0.8125rem] text-danger-700">{error ?? 'Privacy settings are unavailable.'}</p>

  async function save(input: Parameters<typeof memberApi.updatePrivacy>[0], success: string) {
    try {
      const next = await memberApi.updatePrivacy(input)
      setProfile((current) => current ? { ...current, privacy: next } : current)
      push({ tone: 'success', title: success })
    } catch (cause) {
      push({ tone: 'error', title: 'Setting not saved', description: cause instanceof ApiError ? cause.message : 'Try again.' })
    }
  }

  async function unblock(member: SocialMember) {
    try {
      await memberApi.unblock(member.member_id)
      setBlocked((current) => current.filter((row) => row.member_id !== member.member_id))
      push({ tone: 'success', title: `${member.display_name} was unblocked.` })
    } catch (cause) {
      push({ tone: 'error', title: 'Could not unblock member', description: cause instanceof Error ? cause.message : 'Try again.' })
    }
  }

  const privacy: PrivacySettings = profile.privacy
  return (
    <div className="space-y-5 pt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.75rem] leading-5 text-ink-500">These settings are stored and enforced by the Flask profile API.</p>
        <ButtonLink to={`/member/members/${publicSlug(profile)}`} size="sm" variant="outline" iconLeft={<Eye className="h-3.5 w-3.5" />}>View public profile</ButtonLink>
      </div>

      <Card><CardHeader title="Profile visibility" description="Private profiles are not listed in public member search." action={<Badge tone={privacy.profile_visibility === 'public' ? 'green' : 'outline'} dot>{privacy.profile_visibility === 'public' ? 'Public' : 'Private'}</Badge>} /><CardBody className="space-y-3"><div className="grid gap-2.5 sm:grid-cols-2"><RadioCard name="visibility" value="public" checked={privacy.profile_visibility === 'public'} onChange={() => void save({ profile_visibility: 'public' }, 'Profile is public')} label={<span className="inline-flex items-center gap-1.5"><Globe className="h-3.5 w-3.5 text-brand-700" aria-hidden /> Public profile</span>} description="Members can discover you and see enabled sections." /><RadioCard name="visibility" value="private" checked={privacy.profile_visibility === 'private'} onChange={() => void save({ profile_visibility: 'private' }, 'Profile is private')} label={<span className="inline-flex items-center gap-1.5"><LockKeyhole className="h-3.5 w-3.5" aria-hidden /> Private profile</span>} description="Your profile is omitted from public member search." /></div><p className="text-[0.6875rem] text-ink-400">Last updated {profile.updated_at ? formatDate(profile.updated_at) : '—'}</p></CardBody></Card>

      <Card><CardHeader title="Member discovery" description="Controls whether your public profile appears in member search." /><CardBody className="space-y-4"><Switch checked={privacy.discoverable} onCheckedChange={(checked) => void save({ discoverable: checked }, checked ? 'You can appear in member search' : 'You are hidden from member search')} label="Discoverable in member search" description="Only public, discoverable members are returned by the Flask search endpoints." /><div className="flex items-start gap-2 rounded-sm border border-line bg-ink-50/60 px-3 py-2.5 text-[0.75rem] leading-5 text-ink-500"><Search className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-400" aria-hidden />Turning discovery off does not delete your profile or relationships.</div></CardBody></Card>

      <Card><CardHeader title="Section visibility" description="Only the six sections supported by the backend are shown here. Contact details, student numbers and payment data are always private." /><CardBody className="divide-y divide-line border-y border-line">{SECTIONS.map((section) => <div key={section.key} className="py-3"><Switch checked={privacy.sections[section.key]} onCheckedChange={(checked) => void save({ sections: { [section.key]: checked } }, `${section.label} visibility updated`)} label={section.label} description={section.description} /></div>)}</CardBody></Card>

      <Card><CardHeader title="Blocked members" description="Blocked members cannot follow you or access protected profile information." /><CardBody>{blocked.length ? <ul className="divide-y divide-line">{blocked.map((member) => <li key={member.member_id} className="flex items-center justify-between gap-3 py-3"><span className="text-[0.8125rem] font-medium text-ink-900">{member.display_name}</span><Button size="xs" variant="outline" onClick={() => void unblock(member)}>Unblock</Button></li>)}</ul> : <p className="text-[0.8125rem] text-ink-500">You have not blocked anyone.</p>}</CardBody></Card>

      <Alert tone="success" title="What always stays private"><span className="inline-flex items-start gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden />Your email address, phone number, student identification number, login credentials, digital ID data and membership payment records are never included in a public profile or search result.</span></Alert>
    </div>
  )
}

export default ProfilePrivacy
