import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowDownRight, ArrowUpRight, Download, Plus, Trash2, ShieldCheck } from '../../components/ui/icons'
import { X } from '../../components/ui/icons'
import { demoFinancial } from '../../data/demo'
import { PageHeader } from '../../components/app/primitives'
import { Alert, Badge, Button, ButtonLink, Card, CardHeader, ConfirmDialog, Dialog, DialogContent, EmptyState, Field, Input, Select, StatusBadge, TableWrap, TBody, TD, TH, THead, TR } from '../../components/ui'
import { DemoNotice, SmallStat, StatStrip, downloadCsv } from './_shared'
import { useToast } from '../../context/ToastContext'
import { cn, currency, formatDate } from '../../lib/utils'
import { financeApi, type FinanceTransaction, type FinanceClaim } from '../../lib/financeApi'

const period = demoFinancial.period

export function AdminFinance() {
  const { push } = useToast()
  const net = demoFinancial.revenue - demoFinancial.expenses

  return (
    <>
      <PageHeader
        title="Financial records"
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Finance' }]}
        actions={
          <>
            <ButtonLink to="/admin/financial/categories" variant="outline" size="sm">Categories</ButtonLink>
            <ButtonLink to="/admin/financial/reports" variant="outline" size="sm">Reports</ButtonLink>
            <ButtonLink to={`/admin/financial/${period.id}`} size="sm">Open period</ButtonLink>
          </>
        }
      />

      <IncomingTransactions />

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader
            title={`${period.name} transactions`}
            description={`${formatDate(period.start)} – ${formatDate(period.end)} · ${period.description}`}
            action={<StatusBadge status={period.status} />}
          />
          <TableWrap>
            <THead><TR><TH>Date</TH><TH>Description</TH><TH>Category</TH><TH>Type</TH><TH className="text-right">Amount</TH></TR></THead>
            <TBody>
              {demoFinancial.transactions.map((transaction) => (
                <TR key={transaction.id}>
                  <TD className="whitespace-nowrap text-ink-500">{formatDate(transaction.date)}</TD>
                  <TD className="font-medium text-ink-900">{transaction.description}</TD>
                  <TD className="text-ink-500">{transaction.category}</TD>
                  <TD>
                    <Badge tone={transaction.type === 'revenue' ? 'green' : 'neutral'}>
                      {transaction.type === 'revenue' ? 'Revenue' : 'Expense'}
                    </Badge>
                  </TD>
                  <TD className={cn('text-right font-semibold tabular', transaction.type === 'revenue' ? 'text-brand-700' : 'text-ink-900')}>
                    {transaction.type === 'revenue' ? '+' : '−'}{currency(transaction.amount)}
                  </TD>
                </TR>
              ))}
            </TBody>
          </TableWrap>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3">
            <p className="text-[0.6875rem] text-ink-400">Opening balance is not tracked; only recorded transactions are shown.</p>
            <Link to={`/admin/financial/${period.id}`} className="text-[0.75rem] font-medium text-brand-800 hover:underline">Manage period</Link>
          </div>
        </Card>

        <div className="space-y-4">
          <div className="rounded-lg border border-line bg-surface p-4">
            <p className="text-[0.8125rem] font-semibold text-ink-900">By category</p>
            <div className="mt-3 space-y-3">
              {[
                { label: 'Membership payments', value: 120000, tone: 'bg-brand-600' },
                { label: 'Sponsorship', value: 300000, tone: 'bg-brand-400' },
                { label: 'Event costs', value: 45500, tone: 'bg-[#D9A441]' },
                { label: 'Equipment', value: 109000, tone: 'bg-[#8C6A3F]' },
                { label: 'Printing', value: 32000, tone: 'bg-ink-300' },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex items-center justify-between text-[0.75rem]">
                    <span className="text-ink-500">{item.label}</span>
                    <span className="font-medium tabular text-ink-900">{currency(item.value)}</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-ink-100">
                    <div className={cn('h-full rounded-full', item.tone)} style={{ width: `${(item.value / 306500) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[0.6875rem] leading-5 text-ink-400">Bars use recorded amounts for the open period and are not a budget comparison.</p>
          </div>

          <div className="rounded-lg border border-line bg-surface">
            <div className="border-b border-line px-4 py-3">
              <p className="text-[0.8125rem] font-semibold text-ink-900">Period actions</p>
            </div>
            <div className="space-y-2 p-4">
              <ButtonLink to={`/admin/financial/${period.id}`} variant="outline" size="sm" className="w-full justify-center">Add transaction</ButtonLink>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-center"
                onClick={() => push({ tone: 'info', title: 'Export is available from the record page', description: 'A period export is available from the reports page using CSV.' })}
              >
                Export period
              </Button>
              <p className="text-[0.6875rem] leading-5 text-ink-400">
                Only an administrator can close a period. Closed periods cannot receive new transactions until reopened.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-line bg-canvas/50 p-4">
            <p className="text-[0.75rem] leading-6 text-ink-500">
              Net position this period: <span className={cn('font-semibold', net >= 0 ? 'text-brand-800' : 'text-danger')}>{currency(net)}</span>. Finance
              records are sensitive; only administrators can access this section.
            </p>
          </div>
        </div>
      </div>

      <DemoNotice />
    </>
  )
}

function IncomingTransactions() {
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([])
  const [claims, setClaims] = useState<FinanceClaim[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [provider, setProvider] = useState('')
  const [status, setStatus] = useState('')
  const [receivedOn, setReceivedOn] = useState('')
  const [claimStatus, setClaimStatus] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState({ provider: 'mpesa', reference: '', amount: '', paid_at: new Date().toISOString().slice(0, 16), recipient: '', note: '' })
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({})
  const [creating, setCreating] = useState(false)
  const [matchOpen, setMatchOpen] = useState(false)
  const [matchId, setMatchId] = useState<number | null>(null)
  const [matching, setMatching] = useState(false)
  const [providers, setProviders] = useState<{ id: string; label: string }[]>([])
  const { push } = useToast()

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const [t, c] = await Promise.all([
        financeApi.transactions({ query: query || undefined, provider: provider || undefined, status: status || undefined, date: receivedOn || undefined }),
        financeApi.claims({ status: claimStatus || undefined }),
      ])
      setTransactions(t.items)
      setClaims(c.items)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load finance data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void load() }, [query, provider, status, receivedOn, claimStatus])

  useEffect(() => {
    financeApi.overview().then((r) => setProviders(r.providers || [])).catch(() => {})
  }, [])

  function openCreate() {
    setCreateForm({
      provider: providers[0]?.id ?? 'mpesa',
      reference: '',
      amount: '',
      paid_at: new Date().toISOString().slice(0, 16),
      recipient: '',
      note: '',
    })
    setCreateErrors({})
    setCreateOpen(true)
  }

  async function saveCreate() {
    const next: Record<string, string> = {}
    if (!providers.find((p) => p.id === createForm.provider)) next.provider = 'Choose a payment channel.'
    if (!createForm.reference.trim()) next.reference = 'Enter the transaction reference.'
    if (!createForm.amount || Number(createForm.amount) <= 0) next.amount = 'Enter the amount received.'
    if (!createForm.paid_at) next.paid_at = 'Choose the date and time received.'
    setCreateErrors(next)
    if (Object.keys(next).length) return
    setCreating(true)
    try {
      const r = await financeApi.createTransaction({
        provider: createForm.provider,
        reference: createForm.reference.trim(),
        amount: Number(createForm.amount),
        currency: 'TZS',
        paid_at: new Date(createForm.paid_at).toISOString(),
        recipient: createForm.recipient.trim() || undefined,
        note: createForm.note.trim() || undefined,
      })
      push({ tone: 'success', title: 'Incoming transaction recorded', description: r.matched ? 'The transaction was matched to a pending claim automatically.' : 'The transaction is available for future matching.' })
      setCreateOpen(false)
      setCreateForm({ provider: 'mpesa', reference: '', amount: '', paid_at: new Date().toISOString().slice(0, 16), recipient: '', note: '' })
      await load()
    } catch (e) {
      push({ tone: 'error', title: 'Transaction not saved', description: e instanceof Error ? e.message : 'The server rejected the transaction.' })
    } finally {
      setCreating(false)
    }
  }

  async function matchSelected() {
    if (!matchId) return
    setMatching(true)
    try {
      const r = await financeApi.matchTransaction(matchId)
      push({ tone: 'success', title: 'Matching checked', description: r.matched ? 'The transaction was matched to the pending claim.' : 'No matching pending claim was found for this transaction.' })
      setMatchOpen(false)
      setMatchId(null)
      await load()
    } catch (e) {
      push({ tone: 'error', title: 'Matching failed', description: e instanceof Error ? e.message : 'The server could not match this transaction.' })
    } finally {
      setMatching(false)
    }
  }

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (query && !t.reference.toLowerCase().includes(query.toLowerCase())) return false
      if (provider && t.provider !== provider) return false
      if (status && t.status !== status) return false
      if (receivedOn && (!t.paid_at || t.paid_at.slice(0, 10) !== receivedOn)) return false
      return true
    })
  }, [transactions, query, provider, status, receivedOn])

  const pendingClaims = useMemo(() => {
    return claims.filter((c) => c.status === 'pending' || c.status === 'awaiting_reconciliation')
  }, [claims])

  const statusColors: Record<string, string> = {
    available: 'text-brand-700',
    claimed: 'text-amber-700',
    matched: 'text-green-700',
    consumed: 'text-green-700',
    reversed: 'text-danger',
    disputed: 'text-danger',
  }

  return (
    <>
      <PageHeader
        title="Incoming Transactions"
        description="Payments the club received independently, before they are matched to members."
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Finance', to: '/admin/financial' }, { label: 'Incoming Transactions' }]}
        actions={
          <Button size="sm" iconLeft={<Plus className="h-3.5 w-3.5" />} onClick={() => openCreate()}>
            Record incoming transaction
          </Button>
        }
      />

      <Card className="mt-4">
        <CardHeader title="Transaction register" description="Search by transaction ID, provider, date and status." />
        <div className="p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <Field label="Transaction ID / reference">
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ABC123456XYZ" />
            </Field>
            <div className="w-px h-8 bg-line" />
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Provider">
                <Select value={provider} onChange={(e) => setProvider(e.target.value)}>
                  <option value="">All channels</option>
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Date received">
                <Input type="date" value={receivedOn} onChange={(e) => setReceivedOn(e.target.value)} />
              </Field>
              <Field label="Status">
                <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="">All statuses</option>
                  <option value="available">Available</option>
                  <option value="claimed">Claimed</option>
                  <option value="consumed">Consumed</option>
                  <option value="reversed">Reversed</option>
                  <option value="disputed">Disputed</option>
                </Select>
              </Field>
            </div>
          </div>
        </div>

        {loading && !transactions.length && !error ? (
          <div className="p-5 text-center text-[0.8125rem] text-ink-400">Loading the transaction register…</div>
        ) : error ? (
          <div className="p-5">
            <EmptyState
              title="Transaction register unavailable"
              description={error}
              action={<Button variant="outline" size="sm" onClick={() => void load()}>Retry</Button>}
            />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No incoming transactions yet"
              description="Record a transaction received by the club without identifying the sender."
              action={<Button size="sm" iconLeft={<Plus className="h-3.5 w-3.5" />} onClick={() => openCreate()}>Record incoming transaction</Button>}
            />
          </div>
        ) : (
          <TableWrap>
            <THead>
              <TR>
                <TH>Reference</TH>
                <TH>Provider</TH>
                <TH>Amount</TH>
                <TH>Date</TH>
                <TH>Status</TH>
                <TH>Matched member</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {filtered.map((t) => (
                <TR key={t.id}>
                  <TD className="font-mono text-ink-900">{t.reference}</TD>
                  <TD>
                    <span className="text-[0.75rem]">{t.provider_label ?? t.provider}</span>
                  </TD>
                  <TD className="tabular font-semibold">{currency(t.amount)}</TD>
                  <TD className="text-ink-500">{t.paid_at ? formatDate(t.paid_at) : '—'}</TD>
                  <TD>
                    {t.status === 'available' && (
                      <span className={cn('inline-flex items-center gap-1 text-[0.75rem]', statusColors[t.status])}>
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Available
                      </span>
                    )}
                    {t.status === 'claimed' && (
                      <span className={cn('inline-flex items-center gap-1 text-[0.75rem]', statusColors[t.status])}>
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Claimed
                      </span>
                    )}
                    {t.status === 'consumed' && (
                      <span className={cn('inline-flex items-center gap-1 text-[0.75rem]', statusColors[t.status])}>
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Consumed
                      </span>
                    )}
                    {t.status === 'reversed' && (
                      <span className={cn('inline-flex items-center gap-1 text-[0.75rem]', statusColors[t.status])}>
                        <X className="h-3.5 w-3.5" aria-hidden /> Reversed
                      </span>
                    )}
                    {t.status === 'disputed' && (
                      <span className={cn('inline-flex items-center gap-1 text-[0.75rem]', statusColors[t.status])}>
                        <X className="h-3.5 w-3.5" aria-hidden /> Disputed
                      </span>
                    )}
                  </TD>
                  <TD className="text-ink-600">
                    {t.member
                      ? `${t.member.name}${t.member.member_number ? ` · ${t.member.member_number}` : ''}`
                      : '—'}
                  </TD>
                  <TD className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {(t.status === 'available' || t.status === 'claimed') && (
                        <Button variant="outline" size="sm" onClick={() => { setMatchId(t.id); setMatchOpen(true) }}>
                          Match to claim
                        </Button>
                      )}
                      {t.status !== 'available' && (
                        <Button variant="ghost" size="sm" disabled>Matched</Button>
                      )}
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </TableWrap>
        )}
      </Card>

      <Card className="mt-4">
        <CardHeader
          title="Member payment claims"
          description="Transaction IDs members have submitted. Pending claims wait for the money to arrive; verified claims have activated Premium."
          action={
            <div className="flex items-center gap-2">
              <Badge tone="amber">{pendingClaims.length} pending</Badge>
              <Select value={claimStatus} onChange={(e) => setClaimStatus(e.target.value)} aria-label="Filter claims by status">
                <option value="">All claims</option>
                <option value="pending">Pending</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
              </Select>
            </div>
          }
        />
        {claims.length === 0 ? (
          <div className="p-5 text-center text-[0.8125rem] text-ink-400">
            No member claims recorded yet. A member claim appears here once a transaction ID is submitted on the Premium page.
          </div>
        ) : (
          <TableWrap>
            <THead>
              <TR>
                <TH>Member</TH>
                <TH>Reference</TH>
                <TH>Provider</TH>
                <TH>Amount</TH>
                <TH>Submitted</TH>
                <TH>Status</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {claims.map((c) => (
                <TR key={c.id}>
                  <TD className="font-medium text-ink-900">{c.member?.name ?? '—'}</TD>
                  <TD className="font-mono text-ink-900">{c.reference ?? '—'}</TD>
                  <TD className="text-ink-500">{c.provider_label ?? c.provider ?? '—'}</TD>
                  <TD className="tabular">{currency(c.amount)}</TD>
                  <TD className="text-ink-500">{c.submitted_at ? formatDate(c.submitted_at) : '—'}</TD>
                  <TD>
                    <Badge
                      tone={
                        c.status === 'verified' || c.status === 'approved'
                          ? 'green'
                          : c.status === 'rejected'
                            ? 'red'
                            : 'amber'
                      }
                    >
                      {c.status === 'verified' || c.status === 'approved'
                        ? 'Verified'
                        : c.status === 'rejected'
                          ? 'Rejected'
                          : 'Pending'}
                    </Badge>
                  </TD>
                  <TD className="text-right">
                    <Button variant="outline" size="sm" disabled>Claim detail</Button>
                  </TD>
                </TR>
              ))}
            </TBody>
          </TableWrap>
        )}
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent
          title="Record incoming transaction"
          description="Record a payment the club received independently. Do not enter a member name — the transaction is matched to a member later when they submit the same reference."
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button size="sm" loading={creating} onClick={() => void saveCreate()}>Record transaction</Button>
            </>
          }
        >
          <div className="space-y-4">
            <Field label="Transaction ID / reference" htmlFor="tx-ref" required error={createErrors.reference}>
              <Input id="tx-ref" value={createForm.reference} onChange={(e) => setCreateForm({ ...createForm, reference: e.target.value })} placeholder="ABC123456XYZ" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Amount received (TZS)" htmlFor="tx-amount" required error={createErrors.amount}>
                <Input id="tx-amount" type="number" min={1} value={createForm.amount} onChange={(e) => setCreateForm({ ...createForm, amount: e.target.value })} />
              </Field>
              <Field label="Provider" required error={createErrors.provider}>
                <Select id="tx-provider" value={createForm.provider} onChange={(e) => setCreateForm({ ...createForm, provider: e.target.value })}>
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </Select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Date and time received" htmlFor="tx-paid" required error={createErrors.paid_at}>
                <Input id="tx-paid" type="datetime-local" value={createForm.paid_at} onChange={(e) => setCreateForm({ ...createForm, paid_at: e.target.value })} />
              </Field>
              <Field label="Payment provider note" hint="Channel-specific note, if applicable.">
                <Input value={createForm.provider === 'mpesa' ? 'M-Pesa' : createForm.provider === 'mixx' ? 'Mixx by Yas' : ''} readOnly className="bg-ink-50" />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Recipient (optional)">
                <Input id="tx-recipient" value={createForm.recipient} onChange={(e) => setCreateForm({ ...createForm, recipient: e.target.value })} placeholder="Account name on the receipt" />
              </Field>
              <Field label="Notes (optional)">
                <Input id="tx-note" value={createForm.note} onChange={(e) => setCreateForm({ ...createForm, note: e.target.value })} placeholder="Internal note" />
              </Field>
            </div>
            <p className="text-[0.75rem] leading-5 text-ink-500">
              There is no required member selection here. The Treasurer records the transaction; the member matches it later by submitting the same reference on the Premium subscription page.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={matchOpen}
        onOpenChange={setMatchOpen}
        title="Match this transaction now?"
        description={matchId
          ? `This will attempt to match reference ${transactions.find((t) => t.id === matchId)?.reference ?? '…'} to a pending member claim. If the amount, provider and status are correct, the member's Premium subscription will be activated automatically.`
          : ''}
        confirmLabel="Match transaction"
        onConfirm={() => void matchSelected()}
      />
    </>
  )
}

export function AdminFinancialPeriod() {
  const { periodId } = useParams()
  const [transactions, setTransactions] = useState(demoFinancial.transactions)
  const [status, setStatus] = useState<'open' | 'closed'>(period.status as 'open' | 'closed')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState({ description: '', amount: '', date: new Date().toISOString().slice(0, 10), category: 'Event costs', type: 'expense' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [deleting, setDeleting] = useState<number | null>(null)
  const [closing, setClosing] = useState(false)
  const { push } = useToast()

  if (String(period.id) !== periodId) {
    return (
      <>
        <PageHeader title="Period not found" breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Finance', to: '/admin/financial' }]} />
        <Card><div className="p-4"><EmptyState title="This financial period is unavailable" description="It may have been removed. Return to the finance overview." action={<ButtonLink to="/admin/financial" size="sm">Back to finance</ButtonLink>} /></div></Card>
      </>
    )
  }

  const revenue = transactions.filter((row) => row.type === 'revenue').reduce((sum, row) => sum + row.amount, 0)
  const expenses = transactions.filter((row) => row.type === 'expense').reduce((sum, row) => sum + row.amount, 0)

  return (
    <>
      <Link to="/admin/financial" className="mb-4 inline-flex items-center gap-1.5 text-[0.75rem] font-medium text-ink-500 hover:text-ink-900">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
        Finance
      </Link>
      <PageHeader
        title={`${period.name} — ${period.description}`}
        description={`${formatDate(period.start)} – ${formatDate(period.end)}`}
        badge={<StatusBadge status={status} />}
        actions={
          status === 'open' ? (
            <Button size="sm" onClick={() => setClosing(true)}>Close period</Button>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setStatus('open')
                push({ tone: 'info', title: 'Period reopened', description: 'Reopening allows transactions to be corrected.' })
              }}
            >
              Reopen period
            </Button>
          )
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Revenue', value: currency(revenue), hint: 'Recorded income' },
          { label: 'Expenses', value: currency(expenses), hint: 'Recorded spending' },
          { label: 'Net', value: currency(revenue - expenses), hint: 'Revenue minus expenses' },
        ].map((item) => (
          <div key={item.label} className="rounded-lg border border-line bg-surface p-4">
            <p className="text-[0.75rem] text-ink-500">{item.label}</p>
            <p className="mt-1.5 text-[1.125rem] font-semibold tabular tracking-tight text-ink-950">{item.value}</p>
            <p className="text-[0.6875rem] text-ink-400">{item.hint}</p>
          </div>
        ))}
      </div>

      <Card className="mt-4">
        <CardHeader
          title="Transactions"
          description={status === 'closed' ? 'This period is closed. Reopen it to correct transactions.' : 'Record income and expenditure as it happens.'}
          action={<Button size="sm" disabled={status === 'closed'} onClick={() => setDialogOpen(true)} iconLeft={<Plus className="h-3.5 w-3.5" />}>Add transaction</Button>}
        />
        <TableWrap>
          <THead><TR><TH>Date</TH><TH>Description</TH><TH>Category</TH><TH>Type</TH><TH>Recorded by</TH><TH className="text-right">Amount</TH><TH /></TR></THead>
          <TBody>
            {transactions.map((transaction) => (
              <TR key={transaction.id}>
                <TD className="whitespace-nowrap text-ink-500">{formatDate(transaction.date)}</TD>
                <TD className="font-medium text-ink-900">{transaction.description}</TD>
                <TD className="text-ink-500">{transaction.category}</TD>
                <TD><Badge tone={transaction.type === 'revenue' ? 'green' : 'neutral'}>{transaction.type}</Badge></TD>
                <TD className="text-ink-500">{transaction.recordedBy}</TD>
                <TD className="text-right font-semibold tabular">{currency(transaction.amount)}</TD>
                <TD className="text-right">
                  <button
                    type="button"
                    aria-label={`Delete ${transaction.description}`}
                    disabled={status === 'closed'}
                    onClick={() => setDeleting(transaction.id)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] text-ink-400 hover:bg-danger-soft hover:text-danger disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </TD>
              </TR>
            ))}
          </TBody>
        </TableWrap>
      </Card>

      <DemoNotice />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          title="Add a transaction"
          description="Record a single income or expense entry for this period."
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button
                size="sm"
                onClick={() => {
                  const next: Record<string, string> = {}
                  if (!form.description.trim()) next.description = 'Describe the transaction.'
                  if (!form.amount || Number(form.amount) <= 0) next.amount = 'Enter an amount greater than zero.'
                  if (!form.date) next.date = 'Choose a date.'
                  setErrors(next)
                  if (Object.keys(next).length) return
                  setTransactions((current) => [
                    { id: Math.max(...current.map((row) => row.id)) + 1, date: form.date, description: form.description, category: form.category, type: form.type as 'revenue' | 'expense', amount: Number(form.amount), recordedBy: 'Daniel Mushi' },
                    ...current,
                  ])
                  setDialogOpen(false)
                  setForm({ description: '', amount: '', date: new Date().toISOString().slice(0, 10), category: 'Event costs', type: 'expense' })
                  push({ tone: 'success', title: 'Transaction added' })
                }}
              >
                Add transaction
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <Field label="Description" htmlFor="tx-description" required error={errors.description}>
              <Input id="tx-description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="e.g. Workshop materials" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Amount (TZS)" htmlFor="tx-amount" required error={errors.amount}>
                <Input id="tx-amount" type="number" min={1} value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} />
              </Field>
              <Field label="Date" htmlFor="tx-date" required error={errors.date}>
                <Input id="tx-date" type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Type" htmlFor="tx-type">
                <Select id="tx-type" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                  <option value="expense">Expense</option>
                  <option value="revenue">Revenue</option>
                </Select>
              </Field>
              <Field label="Category" htmlFor="tx-category">
                <Select id="tx-category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                  {demoFinancial.categories.map((category) => (
                    <option key={category.id} value={category.name}>{category.name}</option>
                  ))}
                </Select>
              </Field>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this transaction?"
        description="The transaction will be removed from this period and the totals will change."
        confirmLabel="Delete transaction"
        onConfirm={() => {
          setTransactions((current) => current.filter((row) => row.id !== deleting))
          push({ tone: 'info', title: 'Transaction removed', description: 'Totals recalculated in this session.' })
        }}
      />
      <ConfirmDialog
        open={closing}
        onOpenChange={setClosing}
        title="Close this financial period?"
        description="Closed periods cannot receive new transactions. Reopen it if a correction is needed."
        confirmLabel="Close period"
        onConfirm={() => {
          setStatus('closed')
          push({ tone: 'success', title: 'Period closed' })
        }}
      />
    </>
  )
}

export function AdminFinancialCategories() {
  const [categories, setCategories] = useState(demoFinancial.categories)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [type, setType] = useState('expense')
  const [error, setError] = useState('')
  const { push } = useToast()

  return (
    <>
      <PageHeader
        title="Financial categories"
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Finance', to: '/admin/financial' }, { label: 'Categories' }]}
        actions={<Button size="sm" iconLeft={<Plus className="h-3.5 w-3.5" />} onClick={() => setOpen(true)}>Add category</Button>}
      />

      <Card>
        <TableWrap>
          <THead><TR><TH>Category</TH><TH>Type</TH><TH>Status</TH><TH>Built in</TH><TH className="text-right">Transactions</TH></TR></THead>
          <TBody>
            {categories.map((category) => {
              const count = demoFinancial.transactions.filter((row) => row.category === category.name).length
              return (
                <TR key={category.id}>
                  <TD className="font-medium text-ink-900">{category.name}</TD>
                  <TD><Badge tone={category.type === 'revenue' ? 'green' : 'neutral'}>{category.type}</Badge></TD>
                  <TD>
                    <button
                      type="button"
                      onClick={() => {
                        setCategories((current) => current.map((row) => (row.id === category.id ? { ...row, active: !row.active } : row)))
                        push({ tone: 'info', title: 'Category status changed', description: 'Historical transactions are unaffected.' })
                      }}
                      className={cn('inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[0.6875rem] font-medium', category.active ? 'border-brand-200 bg-brand-50 text-brand-800' : 'border-line bg-ink-50 text-ink-500')}
                      aria-pressed={category.active}
                    >
                      <span className={cn('h-1.5 w-1.5 rounded-full', category.active ? 'bg-brand-600' : 'bg-ink-300')} />
                      {category.active ? 'Active' : 'Inactive'}
                    </button>
                  </TD>
                  <TD className="text-ink-500">{category.builtin ? 'Yes' : 'No'}</TD>
                  <TD className="text-right tabular text-ink-500">{count}</TD>
                </TR>
              )
            })}
          </TBody>
        </TableWrap>
        <div className="border-t border-line px-4 py-3">
          <p className="text-[0.6875rem] text-ink-400">Built-in categories cannot be deleted because existing reports depend on them.</p>
        </div>
      </Card>

      <DemoNotice />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          title="Add a category"
          description="New categories are available immediately for new transactions."
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
              <Button
                size="sm"
                onClick={() => {
                  if (name.trim().length < 3) {
                    setError('Enter a category name with at least 3 characters.')
                    return
                  }
                  setCategories((current) => [...current, { id: Math.max(...current.map((row) => row.id)) + 1, name: name.trim(), type, active: true, builtin: false }])
                  setName('')
                  setError('')
                  setOpen(false)
                  push({ tone: 'success', title: 'Category added' })
                }}
              >
                Add category
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <Field label="Name" htmlFor="category-name" required error={error}>
              <Input id="category-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Travel" />
            </Field>
            <Field label="Type" htmlFor="category-type">
              <Select id="category-type" value={type} onChange={(event) => setType(event.target.value)}>
                <option value="expense">Expense</option>
                <option value="revenue">Revenue</option>
              </Select>
            </Field>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export function AdminFinancialReports() {
  const { push } = useToast()
  const [periodClosed, setPeriodClosed] = useState(false)

  return (
    <>
      <PageHeader
        title="Financial reports"
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Finance', to: '/admin/financial' }, { label: 'Reports' }]}
        actions={
          <Button
            variant="outline"
            size="sm"
            iconLeft={<Download className="h-3.5 w-3.5" />}
            onClick={() => {
              const okay = downloadCsv('kiut-digital-club-financial-reports.csv', demoFinancial.reports.map((row) => ({ Period: row.period, Revenue: row.revenue, Expenses: row.expenses, Net: row.net, Status: row.status })))
              push({ tone: okay ? 'success' : 'error', title: okay ? 'Report summary downloaded' : 'Nothing to export' })
            }}
          >
            Export summary
          </Button>
        }
      />

      <Card>
        <CardHeader title="Closed periods" description="Net position by quarter" />
        <TableWrap>
          <THead><TR><TH>Period</TH><TH className="text-right">Revenue</TH><TH className="text-right">Expenses</TH><TH className="text-right">Net</TH><TH>Result</TH><TH>Status</TH></TR></THead>
          <TBody>
            {demoFinancial.reports.map((report) => (
              <TR key={report.period}>
                <TD className="font-medium text-ink-900">{report.period}</TD>
                <TD className="text-right tabular">{currency(report.revenue)}</TD>
                <TD className="text-right tabular">{currency(report.expenses)}</TD>
                <TD className={cn('text-right font-semibold tabular', report.net >= 0 ? 'text-brand-700' : 'text-danger')}>{currency(report.net)}</TD>
                <TD>
                  <span className="inline-flex items-center gap-1 text-[0.75rem] text-ink-500">
                    {report.net >= 0 ? <ArrowUpRight className="h-3.5 w-3.5 text-brand-600" aria-hidden /> : <ArrowDownRight className="h-3.5 w-3.5 text-danger" aria-hidden />}
                    {report.net >= 0 ? 'Surplus' : 'Deficit'}
                  </span>
                </TD>
                <TD><Badge tone="neutral">{report.status}</Badge></TD>
              </TR>
            ))}
            <TR>
              <TD className="font-medium text-ink-900">{period.name} <Badge tone="amber" className="ml-1">current</Badge></TD>
              <TD className="text-right tabular">{currency(demoFinancial.revenue)}</TD>
              <TD className="text-right tabular">{currency(demoFinancial.expenses)}</TD>
              <TD className="text-right font-semibold tabular text-brand-700">{currency(demoFinancial.revenue - demoFinancial.expenses)}</TD>
              <TD className="text-ink-500">{periodClosed ? 'Surplus' : 'Open period'}</TD>
              <TD><StatusBadge status={periodClosed ? 'closed' : 'open'} /></TD>
            </TR>
          </TBody>
        </TableWrap>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3">
          <p className="text-[0.6875rem] text-ink-400">The current period is shown for context and is excluded from the exported summary until closed.</p>
          <Button variant="ghost" size="sm" onClick={() => setPeriodClosed(true)} disabled={periodClosed}>Mark current period closed</Button>
        </div>
      </Card>

      <Alert tone="info" title="Report accuracy" className="mt-4">
        Reports summarise recorded transactions only. They are not audited accounts and should not be treated as official financial statements.
      </Alert>
      <DemoNotice />
    </>
  )
}
