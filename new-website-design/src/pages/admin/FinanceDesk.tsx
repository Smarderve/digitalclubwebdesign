import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, RefreshCw, Wallet } from '../../components/ui/icons'
import { PageHeader } from '../../components/app/primitives'
import { SkeletonLine, StatStripSkeleton, TableSkeleton } from '../../components/app/LoadingStates'
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  Dialog,
  DialogContent,
  Field,
  Input,
  Select,
  StatusText,
} from '../../components/ui'
import { TableWrap, TBody, TD, TH, THead, TR } from '../../components/ui/table'
import { useToast } from '../../context/ToastContext'
import { ApiError } from '../../lib/api'
import { financeApi, type FinanceClaim, type FinanceOverview, type FinanceTransaction } from '../../lib/financeApi'
import { currency, formatDate } from '../../lib/utils'

function statusTone(status: string) {
  if (status === 'consumed' || status === 'approved') return 'green' as const
  if (status === 'disputed' || status === 'rejected') return 'red' as const
  if (status === 'awaiting_manual_review' || status === 'awaiting_reconciliation') return 'amber' as const
  return 'neutral' as const
}

export function AdminFinanceDesk() {
  const { push } = useToast()
  const [overview, setOverview] = useState<FinanceOverview | null>(null)
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([])
  const [claims, setClaims] = useState<FinanceClaim[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [rejecting, setRejecting] = useState<FinanceClaim | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [form, setForm] = useState({ provider: '', reference: '', amount: '', recipient: '', note: '' })

  const load = useCallback(async () => {
    setError(null)
    try {
      const [nextOverview, nextTransactions, nextClaims] = await Promise.all([
        financeApi.overview(),
        financeApi.transactions(),
        financeApi.claims(),
      ])
      setOverview(nextOverview)
      setTransactions(nextTransactions.items)
      setClaims(nextClaims.items)
      setForm((current) => ({
        ...current,
        provider: current.provider || nextOverview.providers[0]?.id || '',
      }))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'The finance workspace could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function recordTransaction() {
    if (!form.reference.trim() || !form.amount) {
      push({ tone: 'error', title: 'Enter the reference and amount received.' })
      return
    }
    setSaving(true)
    try {
      const result = await financeApi.createTransaction({
        provider: form.provider,
        reference: form.reference.trim(),
        amount: Number(form.amount),
        currency: 'TZS',
        recipient: form.recipient.trim() || undefined,
        note: form.note.trim() || undefined,
      })
      push({
        tone: 'success',
        title: result.matched ? 'Payment recorded and matched' : 'Payment recorded',
        description: result.matched
          ? 'The pending claim was verified and Premium activated.'
          : 'No pending claim matched yet. It stays available in the register.',
      })
      setForm((current) => ({ ...current, reference: '', amount: '', note: '' }))
      await load()
    } catch (err) {
      push({
        tone: 'error',
        title: 'Payment not recorded',
        description: err instanceof ApiError ? err.message : 'Check the details and try again.',
      })
    } finally {
      setSaving(false)
    }
  }

  async function match(transaction: FinanceTransaction) {
    try {
      const result = await financeApi.matchTransaction(transaction.id)
      push({
        tone: result.matched ? 'success' : 'info',
        title: result.matched ? 'Claim verified' : 'No matching claim',
        description: result.matched ? 'Premium is now active for this semester.' : 'The transaction stays available.',
      })
      await load()
    } catch (err) {
      push({ tone: 'error', title: 'Match not completed', description: err instanceof ApiError ? err.message : 'Try again.' })
    }
  }

  async function approve(claim: FinanceClaim) {
    try {
      await financeApi.approveClaim(claim.id)
      push({ tone: 'success', title: 'Claim approved', description: 'The subscription is active for this semester.' })
      await load()
    } catch (err) {
      push({ tone: 'error', title: 'Claim not approved', description: err instanceof ApiError ? err.message : 'Try again.' })
    }
  }

  async function reject() {
    if (!rejecting) return
    if (!rejectReason.trim()) return
    try {
      await financeApi.rejectClaim(rejecting.id, rejectReason.trim())
      push({ tone: 'info', title: 'Claim rejected' })
      setRejecting(null)
      setRejectReason('')
      await load()
    } catch (err) {
      push({ tone: 'error', title: 'Claim not rejected', description: err instanceof ApiError ? err.message : 'Try again.' })
    }
  }

  return (
    <>
      <PageHeader
        title="Finance & Membership"
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Finance' }]}
        actions={
          <Button variant="outline" size="sm" iconLeft={<RefreshCw className="h-3.5 w-3.5" />} onClick={() => void load()}>
            Refresh
          </Button>
        }
      />

      {error ? (
        <Alert tone="danger" title="Finance could not be loaded">
          {error}
        </Alert>
      ) : null}

      {loading && !overview ? (
        <div className="space-y-5" role="status" aria-busy="true">
          <span className="sr-only">Loading finance</span>
          <StatStripSkeleton />
          <div className="rounded-lg border border-line bg-surface p-4">
            <SkeletonLine className="h-3.5 w-40" />
            <div className="mt-4">
              <TableSkeleton label="Loading the transaction register" columns={5} rows={4} />
            </div>
          </div>
          <TableSkeleton label="Loading payment claims" columns={6} rows={4} />
        </div>
      ) : overview ? (
        <div className="space-y-5">
          <div className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
            {[
              { label: 'Verified revenue', value: currency(overview.totals.consumed_amount) },
              { label: 'Consumed payments', value: overview.totals.consumed_transactions },
              { label: 'Available transactions', value: overview.totals.available_transactions },
              { label: 'Pending claims', value: overview.totals.pending_claims },
            ].map((item) => (
              <div key={item.label} className="bg-surface px-4 py-3.5">
                <p className="text-[0.6875rem] text-ink-500">{item.label}</p>
                <p className="mt-1 text-[1.125rem] font-semibold tabular text-ink-950">{item.value}</p>
              </div>
            ))}
          </div>

          <Card>
            <CardHeader title="Record a payment received" />
            <CardBody>
              <p className="mb-4 max-w-[70ch] text-[0.75rem] leading-5 text-ink-500">
                Record a payment only after confirming it on the club's Lipa Number records. A member's screenshot is a
                claim, not proof that the club received the money.
              </p>
              {overview.providers.length === 0 ? (
                <Alert tone="warning" title="No payment channel is enabled">
                  Enable Mixx by Yas or M-Pesa and set the Lipa Number in payment settings before recording payments.
                </Alert>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Channel" htmlFor="finance-provider" required>
                    <Select
                      id="finance-provider"
                      value={form.provider}
                      onChange={(event) => setForm({ ...form, provider: event.target.value })}
                    >
                      {overview.providers.map((entry) => (
                        <option key={entry.id} value={entry.id}>{entry.label}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Transaction reference" htmlFor="finance-reference" required>
                    <Input
                      id="finance-reference"
                      value={form.reference}
                      onChange={(event) => setForm({ ...form, reference: event.target.value })}
                      placeholder="As shown in the provider record"
                      autoComplete="off"
                    />
                  </Field>
                  <Field label="Amount received (TZS)" htmlFor="finance-amount" required>
                    <Input
                      id="finance-amount"
                      type="number"
                      min={1}
                      value={form.amount}
                      onChange={(event) => setForm({ ...form, amount: event.target.value })}
                      placeholder={String(overview.plan.price)}
                    />
                  </Field>
                  <Field label="Recipient" htmlFor="finance-recipient" optional hint="The name or number that received the money.">
                    <Input
                      id="finance-recipient"
                      value={form.recipient}
                      onChange={(event) => setForm({ ...form, recipient: event.target.value })}
                    />
                  </Field>
                  <div className="sm:col-span-2">
                    <Field label="Internal note" htmlFor="finance-note" optional>
                      <Input
                        id="finance-note"
                        value={form.note}
                        onChange={(event) => setForm({ ...form, note: event.target.value })}
                      />
                    </Field>
                  </div>
                  <div className="sm:col-span-2">
                    <Button size="sm" loading={saving} onClick={() => void recordTransaction()} iconLeft={<Check className="h-3.5 w-3.5" />}>
                      Record payment
                    </Button>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Transaction register" action={<span className="text-[0.6875rem] text-ink-500">{transactions.length} shown</span>} />
            {transactions.length ? (
              <TableWrap label="Received transactions">
                <THead>
                  <TR>
                    <TH>Reference</TH>
                    <TH>Channel</TH>
                    <TH className="text-right">Amount</TH>
                    <TH>Status</TH>
                    <TH>Member</TH>
                    <TH>Recorded</TH>
                    <TH />
                  </TR>
                </THead>
                <TBody>
                  {transactions.map((row) => (
                    <TR key={row.id}>
                      <TD className="font-mono text-[0.75rem]">{row.reference}</TD>
                      <TD>{row.provider_label}</TD>
                      <TD className="text-right tabular font-medium">{currency(row.amount)}</TD>
                      <TD><StatusText tone={statusTone(row.status)}>{row.status}</StatusText></TD>
                      <TD>{row.member?.name ?? '—'}</TD>
                      <TD className="whitespace-nowrap text-ink-500">{row.recorded_at ? formatDate(row.recorded_at) : '—'}</TD>
                      <TD className="text-right">
                        {row.status === 'available' || row.status === 'claimed' ? (
                          <Button variant="outline" size="sm" onClick={() => void match(row)}>Match claim</Button>
                        ) : null}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </TableWrap>
            ) : (
              <CardBody>
                <p className="py-6 text-center text-[0.8125rem] text-ink-400">No received payments recorded yet.</p>
              </CardBody>
            )}
          </Card>

          <Card>
            <CardHeader title="Payment claims" action={<span className="text-[0.6875rem] text-ink-500">{claims.length} shown</span>} />
            {claims.length ? (
              <TableWrap label="Member payment claims">
                <THead>
                  <TR>
                    <TH>Member</TH>
                    <TH>Reference</TH>
                    <TH>Channel</TH>
                    <TH>Status</TH>
                    <TH>Evidence</TH>
                    <TH>Submitted</TH>
                    <TH />
                  </TR>
                </THead>
                <TBody>
                  {claims.map((row) => (
                    <TR key={row.id}>
                      <TD>
                        <p className="font-medium text-ink-900">{row.member?.name ?? '—'}</p>
                        <p className="text-[0.6875rem] text-ink-500">{row.member?.member_number ?? '—'}</p>
                      </TD>
                      <TD className="font-mono text-[0.75rem]">{row.reference ?? '—'}</TD>
                      <TD>{row.provider_label ?? '—'}</TD>
                      <TD><StatusText tone={statusTone(row.status)}>{row.status.replace(/_/g, ' ')}</StatusText></TD>
                      <TD>
                        {row.evidence_available ? (
                          <Link
                            to={financeApi.evidenceUrl(row.id)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[0.75rem] font-medium text-brand-800 hover:underline"
                          >
                            Open evidence
                          </Link>
                        ) : '—'}
                      </TD>
                      <TD className="whitespace-nowrap text-ink-500">{row.submitted_at ? formatDate(row.submitted_at) : '—'}</TD>
                      <TD className="text-right">
                        {row.status === 'awaiting_reconciliation' || row.status === 'awaiting_manual_review' ? (
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="outline" onClick={() => void approve(row)}>Approve</Button>
                            <Button size="sm" variant="ghost" onClick={() => setRejecting(row)}>Reject</Button>
                          </div>
                        ) : null}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </TableWrap>
            ) : (
              <CardBody>
                <p className="py-6 text-center text-[0.8125rem] text-ink-400">No payment claims yet.</p>
              </CardBody>
            )}
          </Card>

          <p className="flex items-start gap-2 text-[0.75rem] leading-5 text-ink-500">
            <Wallet className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-400" aria-hidden />
            Premium is {currency(overview.plan.price)} per semester ({overview.semester.label}). Figures above come from
            recorded transactions, not from member claims.
          </p>
        </div>
      ) : null}

      <Dialog open={rejecting !== null} onOpenChange={(open) => !open && setRejecting(null)}>
        <DialogContent
          title="Reject this claim?"
          description="The member sees the reason on their Membership page. The payment record is kept."
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setRejecting(null)}>Cancel</Button>
              <Button size="sm" disabled={!rejectReason.trim()} onClick={() => void reject()}>Reject claim</Button>
            </>
          }
        >
          <Field label="Reason" htmlFor="finance-reject-reason" required>
            <Input
              id="finance-reject-reason"
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              placeholder="e.g. No matching payment was received"
            />
          </Field>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default AdminFinanceDesk
