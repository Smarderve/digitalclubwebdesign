import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw, ShieldCheck } from '../../components/ui/icons'
import { PageHeader } from '../../components/app/primitives'
import { TableSkeleton } from '../../components/app/LoadingStates'
import {
  Alert,
  Badge,
  Button,
  ButtonLink,
  Card,
  ConfirmDialog,
  Dialog,
  DialogContent,
  EmptyState,
  Field,
  Input,
  Select,
  TableWrap,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from '../../components/ui'
import { SmallStat, StatStrip } from './_shared'
import { useToast } from '../../context/ToastContext'
import { ApiError } from '../../lib/api'
import { adminApi, ADMIN_POSITIONS, type AdminAdmin, type AdminPosition } from '../../lib/adminApi'
import { formatDate } from '../../lib/utils'

function errorText(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : 'The request could not be completed. Check your connection and try again.'
}

/**
 * The Admins section lists existing administrators and the leadership role each
 * one holds. Every person on this list was first a normal member: administrators
 * are appointed from the members record and no account is created here.
 */
export function Admins() {
  const [rows, setRows] = useState<AdminAdmin[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState('')
  const [pending, setPending] = useState<
    | { type: 'change-role'; row: AdminAdmin; position: AdminPosition | null }
    | { type: 'revoke'; row: AdminAdmin }
    | null
  >(null)
  const { push } = useToast()

  const load = useCallback(async () => {
    setError(null)
    try {
      const data = await adminApi.admins({ per_page: 100 })
      setRows(data.items)
    } catch (problem) {
      setError(errorText(problem))
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const list = rows ?? []
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return list
    return list.filter((row) =>
      [row.display_name, row.email, row.position_label]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle)),
    )
  }, [list, query])

  async function apply() {
    if (!pending) return
    setSaving(true)
    try {
      if (pending.type === 'change-role') {
        if (!pending.position) {
          push({ tone: 'error', title: 'Change not saved', description: 'Choose a role before saving.' })
          return
        }
        const updated = await adminApi.changeAdminRole(pending.row.user_id, pending.position)
        setRows((current) => current?.map((row) => (row.user_id === updated.user_id ? updated : row)) ?? current)
        push({
          tone: 'success',
          title: 'Role updated',
          description: `${updated.display_name ?? updated.email} is now ${updated.position_label ?? pending.position}.`,
        })
      } else {
        const updated = await adminApi.revokeAdmin(pending.row.user_id)
        setRows((current) => current?.filter((row) => row.user_id !== updated.user_id) ?? current)
        push({
          tone: 'success',
          title: 'Administrator access removed',
          description: `${updated.display_name ?? updated.email} is now a normal member again.`,
        })
      }
      setPending(null)
    } catch (problem) {
      push({ tone: 'error', title: 'Change not saved', description: errorText(problem) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Admins"
        description="Existing members with an administrative role. Appointments happen from the members record."
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Admins' }]}
        actions={
          <ButtonLink to="/admin/members" size="sm" variant="outline">
            Members
          </ButtonLink>
        }
      />

      <StatStrip>
        <SmallStat label="Active admins" value={rows ? list.length : '—'} hint="Existing members with access" />
      </StatStrip>

      {error ? (
        <Alert
          tone="danger"
          title="Administrators could not be loaded"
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

      {rows === null && !error ? (
        <Card className="mt-4">
          <div className="p-4">
            <TableSkeleton label="Loading administrators" columns={4} rows={4} widths={['2fr', '1.4fr', '1fr', '1fr']} />
          </div>
        </Card>
      ) : list.length === 0 ? (
        <Card className="mt-4">
          <div className="p-5">
            <EmptyState
              title="No administrators yet"
              description="Appoint the first administrator from the members section. Each administrator is an existing member with an administrative role."
              action={<ButtonLink to="/admin/members" size="sm">Open members</ButtonLink>}
            />
          </div>
        </Card>
      ) : (
        <Card className="mt-4">
          <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
            <div className="min-w-[240px] flex-1">
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search administrators by name or role…"
                aria-label="Search administrators"
              />
            </div>
            <p className="text-[0.75rem] text-ink-500">{filtered.length} administrators</p>
          </div>
          <TableWrap>
            <THead>
              <TR>
                <TH>Administrator</TH>
                <TH>Role</TH>
                <TH>Permissions</TH>
                <TH>Appointed</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {filtered.map((row) => (
                <TR key={row.user_id}>
                  <TD>
                    <Link to={`/admin/admins/${row.user_id}`} className="font-medium text-ink-900 hover:underline">
                      {row.display_name ?? row.email}
                    </Link>
                    <p className="text-[0.6875rem] text-ink-500">{row.email}</p>
                  </TD>
                  <TD>
                    <Badge tone="outline">{row.position_label ?? 'No role assigned'}</Badge>
                  </TD>
                  <TD className="text-ink-500">{row.permissions.length}</TD>
                  <TD className="whitespace-nowrap text-ink-500">
                    {row.appointed_at ? formatDate(row.appointed_at) : '—'}
                  </TD>
                  <TD className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="outline" size="sm" onClick={() => setPending({ type: 'change-role', row, position: row.position })}>
                        Change role
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setPending({ type: 'revoke', row })}>
                        Revoke
                      </Button>
                    </div>
                  </TD>
                </TR>
              ))}
              {filtered.length === 0 ? (
                <TR>
                  <TD colSpan={5} className="py-6 text-center text-[0.8125rem] text-ink-500">
                    No administrator matches “{query}”.
                  </TD>
                </TR>
              ) : null}
            </TBody>
          </TableWrap>
        </Card>
      )}

      <Dialog open={pending?.type === 'change-role'} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent
          title="Edit administrator role"
          description="This changes the leadership role and the permissions attached to it. It does not create a new account or alter the member profile."
          size="md"
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setPending(null)}>
                Cancel
              </Button>
              <Button
                size="sm"
                loading={saving}
                disabled={pending?.type !== 'change-role' || !pending.position}
                onClick={() => void apply()}
              >
                Save role
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <Field label="New administrative role" required>
              <Select
                value={pending?.type === 'change-role' ? pending.position ?? '' : ''}
                onChange={(event) =>
                  setPending((previous) =>
                    previous && previous.type === 'change-role'
                      ? { ...previous, position: (event.target.value || null) as AdminPosition | null }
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
              For example, changing from Treasurer to Secretary moves finance permissions away. The person remains the
              same member account.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={pending?.type === 'revoke'}
        onOpenChange={(open) => !open && setPending(null)}
        title="Remove administrator access?"
        description={
          pending?.type === 'revoke'
            ? `${pending.row.display_name ?? pending.row.email} will remain a registered member. Their account, login and history are not deleted — only their administrative permissions are revoked.`
            : ''
        }
        confirmLabel="Remove access"
        destructive
        onConfirm={() => void apply()}
      />
    </>
  )
}

export { AdminAdminDetail } from './AdminAdminDetail'
