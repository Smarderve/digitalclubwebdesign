import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Eye,
  ShieldCheck,
  ShieldOff,
} from '../../components/ui/icons'
import { PageHeader } from '../../components/app/primitives'
import { Avatar } from '../../components/ui/misc'
import { ProfileSkeleton } from '../../components/app/LoadingStates'
import {
  Alert,
  Badge,
  Button,
  ButtonLink,
  Card,
  CardHeader,
  ConfirmDialog,
  Dialog,
  DialogContent,
  EmptyState,
  Field,
  Input,
  StatusText,
  Select,
} from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { ApiError } from '../../lib/api'
import {
  adminApi,
  ADMIN_POSITIONS,
  type AdminAdmin,
  type AdminPosition,
} from '../../lib/adminApi'
import { formatDate } from '../../lib/utils'

function errorText(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : 'The request could not be completed. Check your connection and try again.'
}

/**
 * An existing administrator's detail page. From here an authorised administrator
 * can edit the person's leadership role or revoke their administrative access.
 */
export function AdminAdminDetail() {
  const { id } = useParams()
  const userId = Number(id)
  const [admin, setAdmin] = useState<AdminAdmin | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<
    | { type: 'change-role'; position: AdminPosition | null }
    | { type: 'revoke' }
    | null
  >(null)
  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const { push } = useToast()

  const load = useCallback(async () => {
    setError(null)
    setAdmin(null)
    try {
      setAdmin(await adminApi.adminDetail(userId))
    } catch (problem) {
      setError(errorText(problem))
    }
  }, [userId])

  useEffect(() => {
    void load()
  }, [load])

  async function apply() {
    if (!admin || !pending) return
    setSaving(true)
    try {
      if (pending.type === 'change-role') {
        if (!pending.position) {
          push({ tone: 'error', title: 'Change not saved', description: 'Choose a role before saving.' })
          return
        }
        const updated = await adminApi.changeAdminRole(admin.user_id, pending.position)
        setAdmin(updated)
        push({
          tone: 'success',
          title: 'Role updated',
          description: `${admin.display_name ?? admin.email} is now a ${updated.position_label ?? pending.position}.`,
        })
      } else {
        await adminApi.revokeAdmin(admin.user_id)
        push({
          tone: 'success',
          title: 'Administrator access removed',
          description: `${admin.display_name ?? admin.email} is now a normal member again.`,
        })
        setAdmin(null)
        return
      }
      setPending(null)
      setPassword('')
    } catch (problem) {
      push({ tone: 'error', title: 'Change not saved', description: errorText(problem) })
    } finally {
      setSaving(false)
    }
  }

  if (error) {
    return (
      <>
        <PageHeader title="Administrator" breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Admins', to: '/admin/admins' }]} />
        <Card>
          <div className="p-4">
            <EmptyState
              title="This administrator could not be loaded"
              description={error}
              action={<Button variant="outline" size="sm" onClick={() => void load()}>Try again</Button>}
            />
          </div>
        </Card>
      </>
    )
  }

  if (!admin) {
    return (
      <>
        <PageHeader title="Administrator" breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Admins', to: '/admin/admins' }]} />
        <Card>
          <div className="p-5">
            <ProfileSkeleton label="Loading the administrator" />
          </div>
        </Card>
      </>
    )
  }

  return (
    <>
      <Link to="/admin/admins" className="mb-4 inline-flex items-center gap-1.5 text-[0.75rem] font-medium text-ink-500 hover:text-ink-900">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Admins
      </Link>
      <PageHeader
        title={admin.display_name ?? admin.email}
        description={[admin.course, admin.year].filter(Boolean).join(' · ') || undefined}
        badge={<StatusText tone="green">Active administrator</StatusText>}
        actions={
          <>
            {admin.member_number ? (
              <ButtonLink to={`/verify-id/${admin.member_number}`} variant="outline" size="sm">
                Verify digital ID
              </ButtonLink>
            ) : null}
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader title="Profile" description="Information supplied by the member" />
            <div className="p-4">
              <dl className="grid gap-3 p-4">
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <dt className="text-[0.75rem] text-ink-500">Email</dt>
                  <dd className="text-[0.8125rem]">{admin.email}</dd>
                </div>
                {admin.member_number ? (
                  <div className="grid grid-cols-[1fr_auto] gap-2">
                    <dt className="text-[0.75rem] text-ink-500">Member ID</dt>
                    <dd className="font-mono text-[0.8125rem]">{admin.member_number}</dd>
                  </div>
                ) : null}
                {admin.course ? (
                  <div className="grid grid-cols-[1fr_auto] gap-2">
                    <dt className="text-[0.75rem] text-ink-500">Course</dt>
                    <dd className="text-[0.8125rem]">{admin.course}</dd>
                  </div>
                ) : null}
                {admin.year ? (
                  <div className="grid grid-cols-[1fr_auto] gap-2">
                    <dt className="text-[0.75rem] text-ink-500">Year of study</dt>
                    <dd className="text-[0.8125rem]">{admin.year}</dd>
                  </div>
                ) : null}
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <dt className="text-[0.75rem] text-ink-500">Administrative role</dt>
                  <dd className="text-[0.8125rem]">{admin.position_label ?? 'No role assigned'}</dd>
                </div>
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <dt className="text-[0.75rem] text-ink-500">Appointed</dt>
                  <dd className="text-[0.8125rem]">
                    {admin.appointed_at ? formatDate(admin.appointed_at) : '—'}
                  </dd>
                </div>
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <dt className="text-[0.75rem] text-ink-500">Appointed by</dt>
                  <dd className="text-[0.8125rem]">
                    {typeof admin.appointed_by === 'number' ? `User #${admin.appointed_by}` : '—'}
                  </dd>
                </div>
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <dt className="text-[0.75rem] text-ink-500">Registered</dt>
                  <dd className="text-[0.8125rem]">
                    {admin.registered_at ? formatDate(admin.registered_at) : '—'}
                  </dd>
                </div>
              </dl>
            </div>
          </Card>

          <Card>
            <CardHeader title="Permissions" description="Effective access for this role" />
            <div className="p-4">
              <p className="text-[0.75rem] leading-relaxed text-ink-500">
                The role shown above determines the permissions this administrator has. For example, the Treasurer can
                manage finance but cannot create learning courses, while the Project Manager manages projects and
                competitions without finance access. The system enforces these limits on the server — not just the UI.
              </p>
              {admin.permissions.length ? (
                <ul className="mt-3 space-y-1.5">
                  {admin.permissions.map((permission) => (
                    <li key={permission} className="flex items-center gap-2 text-[0.75rem] text-ink-700">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden />
                      {permission}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-[0.75rem] text-ink-400">No permissions are attached to the current role assignment.</p>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Appointment note" description="Internal record" />
            <div className="p-4">
              {admin.note ? (
                <p className="text-[0.8125rem] text-ink-700">{admin.note}</p>
              ) : (
                <p className="text-[0.75rem] text-ink-400">No internal note recorded for this appointment.</p>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Access" description="Status and details" />
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[0.75rem] text-ink-500">Administrator access</p>
                <Badge tone="green">Active</Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-[0.75rem] text-ink-500">Role</p>
                <span className="text-[0.75rem] font-medium text-ink-900">
                  {admin.position_label ?? 'Not assigned'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-[0.75rem] text-ink-500">Member account</p>
                <Badge tone="green">Same account reused</Badge>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Account" description="Identity" />
            <div className="p-4">
              <dl className="grid gap-3">
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <dt className="text-[0.75rem] text-ink-500">Member since</dt>
                  <dd className="text-[0.8125rem]">
                    {admin.registered_at ? formatDate(admin.registered_at) : '—'}
                  </dd>
                </div>
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <dt className="text-[0.75rem] text-ink-500">Super admin</dt>
                  <dd className="text-[0.8125rem]">{admin.is_super_admin ? 'Yes' : 'No'}</dd>
                </div>
              </dl>
            </div>
          </Card>

          <Alert tone="info" title="This is the same account">
            Granting, editing or removing administrative access does not create a new account, change the person's name
            or alter their member profile. The existing member account is reused in every case.
          </Alert>
        </div>
      </div>

      {/* Edit role dialog */}
      {pending?.type === 'change-role' && (
        <Dialog open={true} onOpenChange={(open) => !open && setPending(null)}>
          <DialogContent
            title="Edit administrator role"
            description="This changes the leadership role and the permissions attached to it. It does not create a new account, change the person's name or alter their member profile. Confirm with your administrator password."
            size="md"
            footer={
              <>
                <Button variant="outline" size="sm" onClick={() => setPending(null)}>
                  Cancel
                </Button>
                <Button size="sm" loading={saving} disabled={!pending.position || !password} onClick={() => void apply()}>
                  Save role
                </Button>
              </>
            }
          >
            <div className="space-y-4">
              <Field label="New administrative role" required>
                <Select
                  value={pending.position ?? ''}
                  onChange={(event) =>
                    setPending((previous) =>
                      previous && previous.type === 'change-role'
                        ? { ...previous, position: event.target.value as AdminPosition | null }
                        : previous,
                    )
                  }
                >
                  <option value="">Choose a role…</option>
                  {ADMIN_POSITIONS.map((position) => (
                    <option key={position.value} value={position.value}>
                      {position.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <p className="text-[0.75rem] leading-relaxed text-ink-500">
                For example, changing from Treasurer to Secretary moves finance permissions away and gives read-only
                access to authorised information. The person remains the same member account.
              </p>
              <Field
                label="Your password"
                htmlFor="detail-admin-role-password"
                required
                hint="Checked by the server; never stored in the browser."
              >
                <Input
                  id="detail-admin-role-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </Field>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Revoke dialog */}
      {pending?.type === 'revoke' && (
        <ConfirmDialog
          open={true}
          onOpenChange={(open) => !open && setPending(null)}
          title="Remove administrator access?"
          description={`${admin.display_name ?? admin.email} will remain a registered member. Their account, login and history are not deleted — only their administrative permissions are revoked and their admin navigation disappears.`}
          confirmLabel="Remove access"
          destructive
          onConfirm={() => void apply()}
        />
      )}
    </>
  )
}
