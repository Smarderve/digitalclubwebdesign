import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Download,
  Eye,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  UserMinus,
} from '../../components/ui/icons'
import { PageHeader } from '../../components/app/primitives'
import { Avatar } from '../../components/ui/misc'
import { ProfileSkeleton, TableSkeleton } from '../../components/app/LoadingStates'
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
  TableWrap,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from '../../components/ui'
import {
  AdminTable,
  AdminToolbar,
  FilterChips,
  RowActions,
  DropdownItem,
  SmallStat,
  StatStrip,
  downloadCsv,
  useAdminList,
} from './_shared'
import { useToast } from '../../context/ToastContext'
import { ApiError } from '../../lib/api'
import {
  adminApi,
  ADMIN_POSITIONS,
  type AdminMember,
  type AdminMemberDetail,
  type AdminPosition,
} from '../../lib/adminApi'
import { formatDate } from '../../lib/utils'

function errorText(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : 'The request could not be completed. Check your connection and try again.'
}

/**
 * The member directory lists ordinary members (non-administrators).
 *
 * Every person first registers as a normal member. An authorised administrator
 * opens the member's record and appoints them to an administrative role, which
 * reuses the existing account — no new identity, registration or profile is
 * created. The role must be chosen explicitly before the appointment is saved.
 */
export function AdminMembers() {
  const [rows, setRows] = useState<AdminMember[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<'all' | 'student' | 'alumni' | 'inactive'>('all')
  const [approval, setApproval] = useState<'any' | 'approved' | 'pending'>('any')
  const [pending, setPending] = useState<
    | { type: 'appoint'; row: AdminMember; position: AdminPosition | null; note: string }
    | { type: 'access'; row: AdminMember }
    | null
  >(null)
  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const { push } = useToast()

  const load = useCallback(async () => {
    setError(null)
    setRows(null)
    try {
      const data = await adminApi.members({ per_page: 100, role: 'any', approval })
      // Only ordinary members appear here. Administrators are managed from the
      // Admins section, where each one's role and permissions are shown.
      setRows(data.items.filter((row) => row.role !== 'admin'))
    } catch (problem) {
      setError(errorText(problem))
    }
  }, [approval])

  useEffect(() => {
    void load()
  }, [load])

  const directory = rows ?? []
  const matches = useCallback(
    (row: AdminMember, query: string) =>
      `${row.display_name ?? ''} ${row.email} ${row.course ?? ''} ${row.member_number ?? ''} ${row.year ?? ''}`
        .toLowerCase()
        .includes(query),
    [],
  )
  const baseRows = directory.filter((row) => {
    if (status === 'all') return true
    if (status === 'inactive') return !row.is_active
    return row.student_status === status
  })
  const list = useAdminList(baseRows, matches)

  async function apply() {
    if (!pending) return
    setSaving(true)
    try {
      if (pending.type === 'appoint') {
        if (!pending.position) {
          push({ tone: 'error', title: 'Change not saved', description: 'Choose a role for this appointment.' })
          return
        }
        const updated = await adminApi.appointAdmin(pending.row.user_id, pending.position, pending.note || undefined)
        setRows((current) =>
          current?.map((row) => (row.user_id === updated.user_id ? { ...row, ...updated } : row)) ?? current,
        )
        push({
          tone: 'success',
          title: 'Administrator appointed',
          description:
            `${updated.display_name ?? updated.email} is now a ${updated.position_label ?? pending.position} — the same account, with the selected role.`,
        })
      } else {
        const updated = await adminApi.updateMember(pending.row.user_id, {
          is_active: !pending.row.is_active,
          password,
        })
        setRows((current) =>
          current?.map((row) => (row.user_id === updated.user_id ? { ...row, ...updated } : row)) ?? current,
        )
        push({
          tone: 'success',
          title: updated.is_active ? 'Member access restored' : 'Member access suspended',
          description: `${updated.display_name ?? updated.email} — saved by the server.`,
        })
      }
      setPending(null)
      setPassword('')
    } catch (problem) {
      push({ tone: 'error', title: 'Change not saved', description: errorText(problem) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Members"
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Members' }]}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              iconLeft={<Download className="h-3.5 w-3.5" />}
              disabled={!rows}
              onClick={() => {
                const okay = downloadCsv(
                  'kiut-digital-club-members.csv',
                  directory.map((row) => ({
                    Member: row.display_name ?? '',
                    Email: row.email,
                    MemberID: row.member_number ?? '',
                    Course: row.course ?? '',
                    Year: row.year ?? '',
                    Status: row.student_status ?? '',
                    Role: row.role,
                    Access: row.is_active ? 'Active' : 'Suspended',
                    Joined: row.registered_at ?? '',
                  })),
                )
                push({ tone: okay ? 'success' : 'error', title: okay ? 'CSV downloaded' : 'Nothing to export' })
              }}
            >
              Export CSV
            </Button>
            <ButtonLink to="/admin/member-ids" size="sm">
              Member IDs
            </ButtonLink>
            <ButtonLink to="/admin/admins" size="sm" variant="outline">
              Admins
            </ButtonLink>
          </>
        }
      />

      <StatStrip>
        <SmallStat label="Members" value={rows ? directory.length : '—'} hint="Excludes administrators" tone="brand" />
        <SmallStat label="Active access" value={rows ? directory.filter((row) => row.is_active).length : '—'} hint="Can sign in" />
        <SmallStat
          label="Alumni"
          value={rows ? directory.filter((row) => row.student_status === 'alumni').length : '—'}
          hint="Retained records"
        />
        <SmallStat
          label="Administrators"
          value={rows ? directory.filter((row) => row.role === 'admin').length : '—'}
          hint="Appointed members only"
        />
      </StatStrip>

      {error ? (
        <Alert
          tone="danger"
          title="Members could not be loaded"
          className="mt-4"
          action={
            <Button variant="outline" size="sm" iconLeft={<RefreshCw className="h-3.5 w-3.5" />} onClick={() => void load()}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      ) : null}

      <Card className="mt-4">
        <AdminToolbar
          query={list.query}
          onQuery={list.setQuery}
          placeholder="Search members by name, ID or course…"
          count={rows ? `${list.total} members` : 'Loading…'}
        >
          <FilterChips
            label="Approval"
            value={approval}
            onChange={(value) => {
              setApproval(value as typeof approval)
              setStatus('all')
            }}
            options={[
              { value: 'any', label: 'All' },
              { value: 'approved', label: 'Approved' },
              { value: 'pending', label: 'Pending', count: directory.filter((row) => !row.is_approved).length },
            ]}
          />
          <FilterChips
            label="Member status"
            value={status}
            onChange={setStatus}
            options={[
              { value: 'all', label: 'All' },
              { value: 'student', label: 'Students' },
              { value: 'alumni', label: 'Alumni' },
              { value: 'inactive', label: 'No access', count: directory.filter((row) => !row.is_active).length },
            ]}
          />
        </AdminToolbar>
        {rows === null && !error ? (
          <div className="p-4">
            <TableSkeleton label="Loading members" columns={6} rows={8} widths={['2fr', '1.2fr', '1fr', '1fr', '0.9fr', '0.6fr']} />
          </div>
        ) : (
          <AdminTable
            rows={list.visible}
            keyOf={(row) => row.user_id}
            pagination={{
              page: list.page,
              pageCount: list.pageCount,
              onChange: list.setPage,
              totalLabel: `${list.total} members`,
            }}
            emptyTitle="No members match these filters"
            emptyDescription={rows && rows.length ? 'Clear the search or choose a different status.' : 'No member records exist yet.'}
            columns={[
              {
                id: 'name',
                header: 'Member',
                sortValue: (row) => row.display_name ?? row.email,
                cell: (row) => (
                  <Link to={`/admin/members/${row.user_id}`} className="group flex items-center gap-2.5">
                    <Avatar name={row.display_name ?? row.email} avatar={row.avatar} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-ink-900 group-hover:text-brand-800">
                        {row.display_name ?? 'No profile name'}
                      </span>
                      <span className="block truncate text-[0.6875rem] text-ink-400">{row.email}</span>
                    </span>
                  </Link>
                ),
              },
              {
                id: 'id',
                header: 'Member ID',
                cell: (row) => <span className="font-mono text-[0.75rem] text-ink-500">{row.member_number ?? '—'}</span>,
              },
              {
                id: 'course',
                header: 'Course',
                sortValue: (row) => row.course ?? '',
                cell: (row) => (
                  <div>
                    <p className="text-ink-700">{row.course ?? '—'}</p>
                    <p className="text-[0.6875rem] text-ink-400">{row.year ?? ''}</p>
                  </div>
                ),
              },
              {
                id: 'joined',
                header: 'Joined',
                align: 'right',
                sortValue: (row) => row.registered_at ?? '',
                cell: (row) => (
                  <span className="whitespace-nowrap text-ink-500">
                    {row.registered_at ? formatDate(row.registered_at) : '—'}
                  </span>
                ),
              },
              {
                id: 'status',
                header: 'Status',
                cell: (row) => (
                  <div className="flex flex-wrap items-center gap-1">
                    <Badge tone={row.student_status === 'alumni' ? 'outline' : 'green'}>
                      {row.student_status ?? 'member'}
                    </Badge>
                    {!row.is_approved ? <Badge tone="amber">pending approval</Badge> : null}
                    {!row.is_active ? <Badge tone="red">no access</Badge> : null}
                    {row.role === 'admin' ? <Badge tone="outline">admin</Badge> : null}
                  </div>
                ),
              },
              {
                id: 'actions',
                header: '',
                align: 'right',
                cell: (row) => (
                  <RowActions label={`Actions for ${row.display_name ?? row.email}`}>
                    <DropdownItem to={`/admin/members/${row.user_id}`} icon={<Eye className="h-3.5 w-3.5" />}>
                      Open record
                    </DropdownItem>
                    <DropdownItem
                      icon={<ShieldCheck className="h-3.5 w-3.5" />}
                      onSelect={() =>
                        setPending({ type: 'appoint', row, position: null, note: '' })
                      }
                    >
                      Make admin
                    </DropdownItem>
                    <DropdownItem
                      icon={<UserMinus className="h-3.5 w-3.5" />}
                      destructive
                      onSelect={() => setPending({ type: 'access', row })}
                    >
                      {row.is_active ? 'Suspend access' : 'Restore access'}
                    </DropdownItem>
                  </RowActions>
                ),
              },
            ]}
          />
        )}
      </Card>

      {/* Make admin: choose the administrative role before saving. */}
      <Dialog
        open={pending?.type === 'appoint'}
        onOpenChange={(open) => !open && setPending(null)}
      >
        <DialogContent
          title="Make this member an administrator"
          description="This reuses the member's existing account — their name, login, profile and history stay the same. Choose the administrative role they should receive; the change is saved on the server and takes effect immediately."
          size="md"
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setPending(null)}>
                Cancel
              </Button>
              <Button size="sm" loading={saving} disabled={pending?.type !== 'appoint' || !pending.position} onClick={() => void apply()}>
                Appoint
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <Field label="Administrative role" required>
              <Select
                value={pending?.type === 'appoint' ? pending.position ?? '' : ''}
                onChange={(event) =>
                  setPending((previous) =>
                    previous && previous.type === 'appoint' ? { ...previous, position: event.target.value as AdminPosition | null } : previous,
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
              Each role grants a specific, limited set of permissions. For example, a Treasurer manages finance but cannot
              create learning courses, and a Project Manager manages projects and competitions but does not receive finance
              access. The person remains the same member account.
            </p>
            <Field
              label="Note"
              htmlFor="appoint-note"
              hint="An optional internal note about this appointment."
            >
              <Input
                id="appoint-note"
                value={pending?.type === 'appoint' ? pending.note : ''}
                onChange={(event) =>
                  setPending((previous) => (previous && previous.type === 'appoint' ? { ...previous, note: event.target.value } : previous))
                }
                placeholder="Why this role was chosen"
              />
            </Field>
          </div>
        </DialogContent>
      </Dialog>

      {/* Suspend / restore sign-in access. */}
      <Dialog
        open={pending?.type === 'access'}
        onOpenChange={(open) => {
          if (!open) {
            setPending(null)
            setPassword('')
          }
        }}
      >
        <DialogContent
          title={pending?.type === 'access' && pending.row.is_active ? 'Suspend member access?' : 'Restore member access?'}
          description="Access changes take effect immediately. Confirm with your administrator password."
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setPending(null)}>
                Cancel
              </Button>
              <Button size="sm" loading={saving} disabled={!password} onClick={() => void apply()}>
                {pending?.type === 'access' && pending.row.is_active ? 'Suspend' : 'Restore'}
              </Button>
            </>
          }
        >
          <Field
            label="Your password"
            htmlFor="admin-access-password"
            required
            hint="Checked by the server; never stored in the browser."
          >
            <Input
              id="admin-access-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
        </DialogContent>
      </Dialog>
    </>
  )
}

/**
 * The member's own record. From here an administrator can appoint the member
 * to an administrative role (if they are not already an administrator), or
 * suspend or restore their sign-in access.
 */
export function AdminMemberDetail() {
  const { id } = useParams()
  const userId = Number(id)
  const [member, setMember] = useState<AdminMemberDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<
    | { type: 'appoint'; position: AdminPosition | null; note: string }
    | { type: 'access' }
    | null
  >(null)
  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const { push } = useToast()

  const load = useCallback(async () => {
    setError(null)
    setMember(null)
    try {
      setMember(await adminApi.member(userId))
    } catch (problem) {
      setError(errorText(problem))
    }
  }, [userId])

  useEffect(() => {
    void load()
  }, [load])

  async function apply() {
    if (!member || !pending) return
    setSaving(true)
    try {
      if (pending.type === 'appoint') {
        if (!pending.position) {
          push({ tone: 'error', title: 'Change not saved', description: 'Choose a role for this appointment.' })
          return
        }
        const updated = await adminApi.appointAdmin(member.user_id, pending.position, pending.note || undefined)
        setMember((current) => (current ? { ...current, ...updated } : current))
        push({
          tone: 'success',
          title: 'Administrator appointed',
          description:
            `${member.display_name ?? member.email} is now a ${updated.position_label ?? pending.position} — the same account.`,
        })
      } else {
        const updated = await adminApi.updateMember(member.user_id, {
          is_active: !member.is_active,
          password,
        })
        setMember((current) => (current ? { ...current, ...updated } : current))
        push({
          tone: 'success',
          title: updated.is_active ? 'Member access restored' : 'Member access suspended',
          description: 'The change was saved by the server.',
        })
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
        <PageHeader title="Member record" breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Members', to: '/admin/members' }]} />
        <Card>
          <div className="p-4">
            <EmptyState
              title="This member record could not be loaded"
              description={error}
              action={<Button variant="outline" size="sm" onClick={() => void load()}>Try again</Button>}
            />
          </div>
        </Card>
      </>
    )
  }

  if (!member) {
    return (
      <>
        <PageHeader title="Member record" breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Members', to: '/admin/members' }]} />
        <Card>
          <div className="p-5">
            <ProfileSkeleton label="Loading the member record" />
          </div>
        </Card>
      </>
    )
  }

  const isAlreadyAdmin = member.role === 'admin'

  return (
    <>
      <Link to="/admin/members" className="mb-4 inline-flex items-center gap-1.5 text-[0.75rem] font-medium text-ink-500 hover:text-ink-900">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Members
      </Link>
      <PageHeader
        title={member.display_name ?? member.email}
        description={[member.course, member.year].filter(Boolean).join(' · ') || undefined}
        badge={<StatusText tone={member.is_active ? 'green' : 'red'}>{member.is_active ? 'Active access' : 'No access'}</StatusText>}
        actions={
          <>
            {member.member_number ? (
              <ButtonLink to={`/verify-id/${member.member_number}`} variant="outline" size="sm">
                Verify digital ID
              </ButtonLink>
            ) : null}
            {isAlreadyAdmin ? (
              <ButtonLink to="/admin/admins" variant="outline" size="sm">
                View in Admins
              </ButtonLink>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setPending({ type: 'appoint', position: null, note: '' })}>
                Make admin
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setPending({ type: 'access' })}>
              {member.is_active ? 'Suspend access' : 'Restore access'}
            </Button>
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
                  <dt className="text-[0.75rem] text-ink-500">Member ID</dt>
                  <dd className="font-mono text-[0.8125rem]">{member.member_number ?? 'Not issued'}</dd>
                </div>
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <dt className="text-[0.75rem] text-ink-500">Email</dt>
                  <dd className="text-[0.8125rem]">{member.email}</dd>
                </div>
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <dt className="text-[0.75rem] text-ink-500">Course</dt>
                  <dd className="text-[0.8125rem]">{member.course ?? '—'}</dd>
                </div>
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <dt className="text-[0.75rem] text-ink-500">Year of study</dt>
                  <dd className="text-[0.8125rem]">{member.year ?? '—'}</dd>
                </div>
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <dt className="text-[0.75rem] text-ink-500">Member since</dt>
                  <dd className="text-[0.8125rem]">{member.registered_at ? formatDate(member.registered_at) : '—'}</dd>
                </div>
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <dt className="text-[0.75rem] text-ink-500">Points balance</dt>
                  <dd className="tabular text-[0.8125rem]">{member.points?.total ?? '—'}</dd>
                </div>
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <dt className="text-[0.75rem] text-ink-500">Rank</dt>
                  <dd className="tabular text-[0.8125rem]">{member.points?.rank ?? '—'}</dd>
                </div>
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <dt className="text-[0.75rem] text-ink-500">Role</dt>
                  <dd className="text-[0.8125rem]">
                    {isAlreadyAdmin ? 'Administrator' : 'Member'}
                  </dd>
                </div>
              </dl>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Projects"
              description="Submitted by this member"
              action={<Badge tone="outline">{member.counts?.projects ?? 0}</Badge>}
            />
            {member.counts?.projects ? (
              <div className="px-4 py-6 text-[0.8125rem] text-ink-600">
                {member.counts.projects} project{member.counts.projects === 1 ? '' : 's'} recorded. The project list is
                shown in the projects area and the member portal.
              </div>
            ) : (
              <div className="p-4">
                <EmptyState compact title="No projects recorded" description="This member has not submitted a project yet." />
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="Points history" description="Latest recorded transactions" />
            <div className="px-4 py-6 text-[0.8125rem] text-ink-600">
              {member.counts?.reward_transactions
                ? `${member.counts.reward_transactions} points transactions recorded. The full ledger is available on the rewards page.`
                : 'No points transactions recorded for this member.'}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Account" description="Access and identity" />
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[0.75rem] text-ink-500">Access</p>
                <Badge tone={member.is_active ? 'green' : 'red'}>
                  {member.is_active ? 'Can sign in' : 'Suspended'}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-[0.75rem] text-ink-500">Registration</p>
                <Badge tone="green">Automatic</Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-[0.75rem] text-ink-500">Administrative role</p>
                <span className="text-[0.75rem] font-medium text-ink-900">
                  {isAlreadyAdmin ? 'Administrator' : 'None'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-[0.75rem] text-ink-500">Membership</p>
                <Badge tone={member.membership?.state === 'active' ? 'green' : 'neutral'}>
                  {member.membership?.state ?? 'none'}
                </Badge>
              </div>
              {member.membership?.valid_until ? (
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[0.75rem] text-ink-500">Valid until</p>
                  <span className="text-[0.75rem] text-ink-700">{formatDate(member.membership.valid_until)}</span>
                </div>
              ) : null}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Membership payments"
              description="Recorded membership fees"
              action={<ButtonLink to="/admin/payments" variant="ghost" size="sm">Payments</ButtonLink>}
            />
            <div className="p-4">
              <EmptyState
                compact
                icon={<Eye className="h-4 w-4" aria-hidden />}
                title="Payment records are not exposed here yet"
                description="The payments page is still being connected to the club database. No payment totals are shown rather than guessed."
              />
            </div>
          </Card>

          <Alert tone="info" title="Deleting an account">
            Account deletion is not available in this portal. It stays on the original administration screens, where the
            server performs the guarded removal.
          </Alert>
        </div>
      </div>

      {!isAlreadyAdmin && (
        <Dialog open={pending?.type === 'appoint'} onOpenChange={(open) => !open && setPending(null)}>
          <DialogContent
            title="Make this member an administrator"
            description="This reuses the member's existing account — their name, login, profile and history stay the same. Choose the administrative role they should receive; the change is saved on the server and takes effect immediately."
            size="md"
            footer={
              <>
                <Button variant="outline" size="sm" onClick={() => setPending(null)}>
                  Cancel
                </Button>
                <Button size="sm" loading={saving} disabled={pending?.type !== 'appoint' || !pending.position} onClick={() => void apply()}>
                  Appoint
                </Button>
              </>
            }
          >
            <div className="space-y-4">
              <Field label="Administrative role" required>
                <Select
                  value={pending?.type === 'appoint' ? pending.position ?? '' : ''}
                  onChange={(event) =>
                    setPending((previous) =>
                      previous && previous.type === 'appoint'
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
                Each role grants a specific, limited set of permissions. For example, a Treasurer manages finance but cannot
                create learning courses, and a Project Manager manages projects and competitions but does not receive finance
                access. The person remains the same member account.
              </p>
              <Field
                label="Note"
                htmlFor="detail-appoint-note"
                hint="An optional internal note about this appointment."
              >
                <Input
                  id="detail-appoint-note"
                  value={pending?.type === 'appoint' ? pending.note : ''}
                  onChange={(event) =>
                    setPending((previous) =>
                      previous && previous.type === 'appoint' ? { ...previous, note: event.target.value } : previous,
                    )
                  }
                  placeholder="Why this role was chosen"
                />
              </Field>
            </div>
          </DialogContent>
        </Dialog>
      )}

      <Dialog
        open={pending?.type === 'access'}
        onOpenChange={(open) => {
          if (!open) {
            setPending(null)
            setPassword('')
          }
        }}
      >
        <DialogContent
          title={member.is_active ? 'Suspend member access?' : 'Restore member access?'}
          description="Confirm with your administrator password."
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setPending(null)}>
                Cancel
              </Button>
              <Button size="sm" loading={saving} disabled={!password} onClick={() => void apply()}>
                {member.is_active ? 'Suspend' : 'Restore'}
              </Button>
            </>
          }
        >
          <Field
            label="Your password"
            htmlFor="detail-access-password"
            required
            hint="Checked by the server; never stored in the browser."
          >
            <Input
              id="detail-access-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
        </DialogContent>
      </Dialog>
    </>
  )
}
