import { useMemo, useState } from 'react'
import {
  Check,
  Clock,
  Crown,
  FileText,
  Minus,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from '../../components/ui/icons'
import { memberApi, type MembershipConfig, type MembershipPayment, type MembershipPaymentMethod } from '../../lib/memberApi'
import { useMemberData } from '../../lib/useMemberData'
import { ApiError } from '../../lib/api'
import { ErrorBlock } from '../../components/app/DataState'
import { DashboardSkeleton } from '../../components/app/LoadingStates'
import { PageHeader } from '../../components/app/primitives'
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  Dialog,
  DialogContent,
  Field,
  FileInput,
  Input,
  RadioCard,
  Select,
  StatusText,
  TableWrap,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from '../../components/ui'
import { ButtonLink } from '../../components/ui/button'
import { formatDate } from '../../lib/utils'
import {
  COMPARISON_ROWS,
  FREE_BENEFITS,
  PREMIUM_BENEFITS,
  PREMIUM_PRICE_LABEL,
  type ComparisonValue,
} from '../../features/membership/plans'

function statusBadge(payment: MembershipPayment) {
  if (payment.status === 'verified') return <StatusText tone="green">Verified</StatusText>
  if (payment.status === 'rejected') return <StatusText tone="red">Rejected</StatusText>
  return <StatusText tone="amber">Pending verification</StatusText>
}

function comparisonCell(value: ComparisonValue, premium = false) {
  if (value === 'included') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[0.8125rem] text-ink-700">
        <Check className={premium ? 'h-4 w-4 text-brand-700' : 'h-4 w-4 text-ink-400'} aria-hidden />
        Included
      </span>
    )
  }
  if (value === 'not-included') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[0.8125rem] text-ink-400">
        <Minus className="h-4 w-4" aria-hidden />
        Not included
      </span>
    )
  }
  return <span className="text-[0.8125rem] text-ink-700">{value}</span>
}

export function Membership({ embedded = false }: { embedded?: boolean } = {}) {
  const { data, loading, error, reload } = useMemberData(() => memberApi.membership(), [])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [method, setMethod] = useState<MembershipPaymentMethod['id']>('mobile_money')
  const [provider, setProvider] = useState('')
  const [evidenceKind, setEvidenceKind] = useState<'screenshot' | 'receipt'>('screenshot')
  const [reference, setReference] = useState('')
  const [proof, setProof] = useState<File | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const header = embedded ? null : <PageHeader title="Membership" />

  const config: MembershipConfig | null = data?.config ?? null
  const premiumActive = data?.state === 'valid' && data?.plan?.tier === 'premium'
  const pending = data?.pending_payment ?? null
  const latest = data?.latest_payment ?? null
  const latestRejected = data?.payments.find((payment) => payment.status === 'rejected') ?? null

  const selectedMethod = useMemo(
    () => config?.methods.find((entry) => entry.id === method) ?? null,
    [config, method],
  )

  function openUpgrade() {
    const preferred =
      config?.methods.find((entry) => entry.id === 'mobile_money' && entry.configured) ??
      config?.methods.find((entry) => entry.configured) ??
      config?.methods[0]
    setMethod(preferred?.id ?? 'mobile_money')
    setProvider(config?.providers?.[0]?.id ?? '')
    setEvidenceKind('screenshot')
    setReference('')
    setProof(null)
    setConfirmed(false)
    setSubmitError(null)
    setFieldErrors({})
    setDialogOpen(true)
  }

  async function submitPayment() {
    if (!config) return
    if (!confirmed) {
      setSubmitError('Confirm that you have made the payment before submitting.')
      return
    }
    setSubmitting(true)
    setSubmitError(null)
    setFieldErrors({})
    try {
      await memberApi.submitMembershipPayment({
        method,
        reference: reference.trim(),
        confirmed,
        provider: method === 'mobile_money' ? provider : undefined,
        claimType: proof ? evidenceKind : 'transaction_id',
        proof,
      })
      setDialogOpen(false)
      reload()
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message)
        setFieldErrors(err.details ?? {})
      } else {
        setSubmitError('The payment could not be submitted. Check your connection and try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading && !data) {
    return (
      <>
        {header}
        <DashboardSkeleton label="Loading your membership" />
      </>
    )
  }

  if (error || !data || !config) {
    return (
      <>
        {header}
        <ErrorBlock message={error ?? 'Your membership record could not be loaded.'} onRetry={reload} />
      </>
    )
  }

  const semester = config.semester

  return (
    <>
      {header}

      <div className="space-y-6">
        {/* Current plan */}
        <Card>
          <CardBody>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3">
                <span
                  className={
                    premiumActive
                      ? 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700'
                      : 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink-50 text-ink-500'
                  }
                >
                  {premiumActive ? <Crown className="h-5 w-5" aria-hidden /> : <ShieldCheck className="h-5 w-5" aria-hidden />}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[1.125rem] font-semibold text-ink-950">
                      {premiumActive ? 'Digital Club Premium' : 'Free membership'}
                    </h2>
                    {pending ? <StatusText tone="amber">Payment pending</StatusText> : null}
                  </div>
                  <p className="mt-1 max-w-[68ch] text-[0.8125rem] leading-6 text-ink-500">
                    {premiumActive
                      ? `Full Premium access is active for ${semester.label}.`
                      : 'Free membership gives you the dashboard, your Digital ID, public learning resources, general competitions and club activities.'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <ButtonLink to="/member/digital-id" variant="outline" size="sm">
                  Digital ID
                </ButtonLink>
                <Button
                  size="sm"
                  onClick={openUpgrade}
                  disabled={Boolean(pending)}
                  iconLeft={premiumActive ? <RefreshCw className="h-3.5 w-3.5" /> : <Crown className="h-3.5 w-3.5" />}
                >
                  {pending ? 'Verification in progress' : premiumActive ? 'Renew Premium' : 'Upgrade to Premium'}
                </Button>
              </div>
            </div>

            {premiumActive && latest ? (
              <dl className="mt-5 grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Semester', value: latest.semester ?? semester.label },
                  { label: 'Payment amount', value: `TSh ${latest.amount.toLocaleString()}` },
                  { label: 'Payment method', value: paymentMethodLabel(latest.method) },
                  { label: 'Transaction reference', value: latest.reference ?? '—' },
                  { label: 'Activated', value: latest.verified_at ? formatDate(latest.verified_at) : latest.recorded_at ? formatDate(latest.recorded_at) : '—' },
                  { label: 'Valid from', value: latest.period.start ? formatDate(latest.period.start) : '—' },
                  { label: 'Expires', value: latest.period.end ? formatDate(latest.period.end) : '—' },
                  {
                    label: 'Status',
                    value: latest.days_remaining !== null && latest.days_remaining >= 0
                      ? `${latest.days_remaining} days remaining`
                      : 'Active',
                  },
                ].map((item) => (
                  <div key={item.label} className="bg-surface px-4 py-3">
                    <dt className="text-[0.75rem] text-ink-500">{item.label}</dt>
                    <dd className="mt-0.5 break-words text-[0.8125rem] font-semibold text-ink-900">{item.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}

            {!premiumActive && data.state === 'expired' ? (
              <div className="mt-4">
                <Alert tone="warning" title="Your Premium membership has ended">
                  {data.days_expired
                    ? `It ended ${data.days_expired} day${data.days_expired === 1 ? '' : 's'} ago. `
                    : 'It has ended. '}
                  You are back on Free membership. Renew for {semester.label} to restore Premium access.
                </Alert>
              </div>
            ) : null}

            {pending ? (
              <div className="mt-4">
                <Alert tone="info" title="Payment submitted — waiting for verification">
                  <span className="block">
                    {`TSh ${pending.amount.toLocaleString()} · ${paymentMethodLabel(pending.method)} · ${pending.semester ?? semester.label}`}
                  </span>
                  <span className="mt-1 block">
                    Reference {pending.reference ?? '—'} · submitted {pending.recorded_at ? formatDate(pending.recorded_at) : 'recently'}.
                    Premium starts only after the club verifies this payment.
                  </span>
                </Alert>
              </div>
            ) : null}

            {!pending && latestRejected ? (
              <div className="mt-4">
                <Alert tone="danger" title="Your last payment could not be verified">
                  {latestRejected.rejection_reason ?? 'The club could not match this payment. Submit a new payment or contact the club.'}
                </Alert>
              </div>
            ) : null}
          </CardBody>
        </Card>

        {/* Plans */}
        <div className="grid gap-5 lg:grid-cols-2 lg:items-stretch">
          <Card>
            <CardBody className="flex h-full flex-col">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[1.0625rem] font-semibold text-ink-950">Free</h2>
                  <p className="mt-1 text-[0.8125rem] leading-5 text-ink-500">The standard membership option.</p>
                </div>
                {!premiumActive ? <StatusText tone="green">Current plan</StatusText> : null}
              </div>
              <p className="mt-4 text-[1.75rem] font-semibold leading-none tracking-tight text-ink-950">TSh 0</p>
              <p className="mt-1 text-[0.75rem] text-ink-500">Free registration · no payment required</p>
              <ul className="mt-4 space-y-2 border-t border-line pt-4">
                {FREE_BENEFITS.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2 text-[0.8125rem] leading-5 text-ink-600">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden />
                    {benefit}
                  </li>
                ))}
              </ul>
              <p className="mt-auto pt-4 text-[0.6875rem] leading-5 text-ink-400">
                Free membership stays available. Premium adds the items listed beside it.
              </p>
            </CardBody>
          </Card>

          <Card className="border-brand-300 ring-1 ring-brand-100">
            <CardBody className="flex h-full flex-col">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Crown className="h-4 w-4 text-brand-700" aria-hidden />
                    <h2 className="text-[1.0625rem] font-semibold text-ink-950">Digital Club Premium</h2>
                  </div>
                  <p className="mt-1 text-[0.8125rem] leading-5 text-ink-500">All Free membership benefits, plus:</p>
                </div>
                {premiumActive ? <StatusText tone="green">Current plan</StatusText> : null}
              </div>
              <div className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="text-[1.75rem] font-semibold leading-none tracking-tight text-ink-950">
                  {PREMIUM_PRICE_LABEL}
                </span>
                <span className="text-[0.8125rem] text-ink-500">/ semester</span>
              </div>
              <p className="mt-1 text-[0.75rem] text-ink-500">
                {semester.label} · manual renewal
              </p>
              <ul className="mt-4 grid flex-1 gap-3 border-t border-line pt-4 sm:grid-cols-2">
                {PREMIUM_BENEFITS.map((benefit) => (
                  <li key={benefit.title} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-700" aria-hidden />
                    <span className="min-w-0">
                      <span className="block text-[0.8125rem] font-medium leading-5 text-ink-900">{benefit.title}</span>
                      <span className="mt-0.5 block text-[0.6875rem] leading-5 text-ink-500">{benefit.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                <Button
                  onClick={openUpgrade}
                  disabled={Boolean(pending)}
                  iconLeft={<Crown className="h-3.5 w-3.5" />}
                >
                  {pending ? 'Awaiting verification' : premiumActive ? 'Renew Premium' : `Upgrade — ${PREMIUM_PRICE_LABEL} / semester`}
                </Button>
                <span className="text-[0.6875rem] leading-5 text-ink-500">
                  Premium activates after payment verification.
                </span>
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Comparison */}
        <Card>
          <CardHeader
            title="Compare memberships"
            description="What each plan includes. Premium includes every Free benefit."
          />
          <TableWrap>
            <THead>
              <TR>
                <TH>Benefit</TH>
                <TH>Free</TH>
                <TH className="text-brand-800">Premium</TH>
              </TR>
            </THead>
            <TBody>
              {COMPARISON_ROWS.map((row) => (
                <TR key={row.benefit}>
                  <TD className="font-medium text-ink-900">{row.benefit}</TD>
                  <TD>{comparisonCell(row.free)}</TD>
                  <TD>{comparisonCell(row.premium, true)}</TD>
                </TR>
              ))}
            </TBody>
          </TableWrap>
        </Card>

        {/* Payment history */}
        <Card>
          <CardHeader
            title="Payment history"
            description="Payments submitted for Digital Club Premium and their verification status."
          />
          {data.payments.length ? (
            <TableWrap>
              <THead>
                <TR>
                  <TH>Date</TH>
                  <TH>Amount</TH>
                  <TH>Method</TH>
                  <TH>Reference</TH>
                  <TH>Status</TH>
                  <TH>Semester</TH>
                </TR>
              </THead>
              <TBody>
                {data.payments.map((payment) => (
                  <TR key={payment.id}>
                    <TD className="whitespace-nowrap">{payment.recorded_at ? formatDate(payment.recorded_at) : '—'}</TD>
                    <TD className="whitespace-nowrap font-medium text-ink-900">TSh {payment.amount.toLocaleString()}</TD>
                    <TD>{paymentMethodLabel(payment.method)}</TD>
                    <TD className="whitespace-nowrap font-mono text-[0.75rem] text-ink-600">{payment.reference ?? '—'}</TD>
                    <TD>{statusBadge(payment)}</TD>
                    <TD className="text-ink-500">{payment.semester ?? '—'}</TD>
                  </TR>
                ))}
              </TBody>
            </TableWrap>
          ) : (
            <div className="px-5 py-8">
              <FileText className="h-5 w-5 text-ink-400" aria-hidden />
              <p className="mt-2 text-[0.8125rem] font-semibold text-ink-900">No payments yet</p>
              <p className="mt-1 max-w-[60ch] text-[0.75rem] leading-5 text-ink-500">
                Premium payment submissions and their verification results appear here. Free membership needs no payment.
              </p>
            </div>
          )}
        </Card>

        {/* Payment information */}
        <Card>
          <CardHeader title="How Premium payment works" />
          <CardBody className="space-y-3">
            <ol className="grid gap-3 text-[0.8125rem] leading-6 text-ink-600 sm:grid-cols-3">
              <li className="rounded-md border border-line px-3.5 py-3">
                <span className="block text-[0.75rem] font-medium text-ink-500">1 · Pay</span>
                <span className="mt-1 block">
                  Pay {PREMIUM_PRICE_LABEL} for {semester.label} by mobile money or in person. Use the instructions shown when you start the upgrade.
                </span>
              </li>
              <li className="rounded-md border border-line px-3.5 py-3">
                <span className="block text-[0.75rem] font-medium text-ink-500">2 · Submit</span>
                <span className="mt-1 block">
                  Send the transaction reference{config.proof_required ? ' and proof of payment' : ''} from the Membership page.
                </span>
              </li>
              <li className="rounded-md border border-line px-3.5 py-3">
                <span className="block text-[0.75rem] font-medium text-ink-500">3 · Verify</span>
                <span className="mt-1 block">
                  The club checks the payment. Premium activates only after it is verified, and expires at the end of the semester.
                </span>
              </li>
            </ol>
            <p className="flex items-start gap-2 text-[0.75rem] leading-5 text-ink-500">
              <Wallet className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-400" aria-hidden />
              Mobile money and manual payment are the approved methods. Online mobile money provider integration is not active yet,
              so a submission is a claim the club verifies — never an automatic activation.
            </p>
          </CardBody>
        </Card>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          title={premiumActive ? 'Renew Digital Club Premium' : 'Upgrade to Digital Club Premium'}
          description={`${PREMIUM_PRICE_LABEL} for ${semester.label}. Premium activates after the club verifies your payment.`}
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setDialogOpen(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button
                size="sm"
                type="submit"
                form="membership-payment-form"
                loading={submitting}
                disabled={
                  !selectedMethod?.configured ||
                  !reference.trim() ||
                  !confirmed ||
                  (method === 'mobile_money' && !provider)
                }
              >
                Submit for verification
              </Button>
            </>
          }
        >
          <form
            id="membership-payment-form"
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault()
              void submitPayment()
            }}
          >
            <div className="rounded-md border border-line bg-canvas/50 px-4 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-[0.8125rem] font-semibold text-ink-900">Digital Club Premium</p>
                <p className="text-[0.9375rem] font-semibold tabular text-ink-950">
                  {PREMIUM_PRICE_LABEL} <span className="text-[0.75rem] font-normal text-ink-500">/ semester</span>
                </p>
              </div>
              <dl className="mt-2 grid gap-1 text-[0.75rem] text-ink-500 sm:grid-cols-2">
                <div className="flex justify-between gap-2 sm:block">
                  <dt className="inline sm:block">Semester</dt>
                  <dd className="inline font-medium text-ink-800 sm:mt-0.5 sm:block">{semester.label}</dd>
                </div>
                <div className="flex justify-between gap-2 sm:block">
                  <dt className="inline sm:block">Renewal</dt>
                  <dd className="inline font-medium text-ink-800 sm:mt-0.5 sm:block">Manual, at the end of the semester</dd>
                </div>
              </dl>
            </div>

            <div>
              <p className="mb-1.5 text-small font-medium text-ink-800">Payment method</p>
              <div className="space-y-2">
                {config.methods.map((entry) => (
                  <RadioCard
                    key={entry.id}
                    name="membership-method"
                    value={entry.id}
                    checked={method === entry.id}
                    onChange={() => {
                      setMethod(entry.id)
                      setSubmitError(null)
                    }}
                    label={entry.label}
                    description={
                      entry.id === 'mobile_money'
                        ? 'Pay from your phone, then enter the transaction reference.'
                        : 'Pay the club in person, then enter the receipt or reference.'
                    }
                  />
                ))}
              </div>
            </div>

            {method === 'mobile_money' ? (
              <div className="space-y-3 rounded-md border border-line px-3.5 py-3">
                <div>
                  <p className="text-[0.75rem] font-semibold text-ink-900">Official club Lipa Number</p>
                  {config.lipa?.configured ? (
                    <p className="mt-1 font-mono text-[0.9375rem] font-semibold text-ink-950">
                      {config.lipa.number}
                      {config.lipa.name ? (
                        <span className="ml-2 font-sans text-[0.75rem] font-normal text-ink-500">{config.lipa.name}</span>
                      ) : null}
                    </p>
                  ) : (
                    <p className="mt-1 text-[0.75rem] leading-5 text-ink-500">
                      The club has not published its Lipa Number yet. Ask the Treasurer before sending money.
                    </p>
                  )}
                </div>
                <Field label="Payment channel" htmlFor="membership-provider" required error={fieldErrors.provider}>
                  <Select
                    id="membership-provider"
                    value={provider}
                    onChange={(event) => setProvider(event.target.value)}
                  >
                    <option value="">Choose the channel you used</option>
                    {(config.providers ?? []).map((entry) => (
                      <option key={entry.id} value={entry.id}>{entry.label}</option>
                    ))}
                  </Select>
                </Field>
                <p className="text-[0.6875rem] leading-5 text-ink-500">
                  Check the recipient name and the amount before paying. The club never asks for your mobile-money PIN.
                </p>
              </div>
            ) : null}

            {selectedMethod ? (
              selectedMethod.instructions ? (
                <div className="whitespace-pre-line rounded-md border border-brand-200 bg-brand-50/60 px-3.5 py-3 text-[0.8125rem] leading-6 text-ink-800">
                  {selectedMethod.instructions}
                </div>
              ) : (
                <Alert tone="warning" title={`${selectedMethod.label} instructions are not configured yet`}>
                  The club has not published {selectedMethod.label.toLowerCase()} account details. Contact the club
                  {config.contact_email ? ` at ${config.contact_email}` : ''} before paying; do not send money to unverified details.
                </Alert>
              )
            ) : null}

            <Field
              label="Transaction reference"
              htmlFor="membership-reference"
              required
              error={fieldErrors.reference}
              hint="The reference or receipt number from the payment you made."
            >
              <Input
                id="membership-reference"
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                placeholder="e.g. MP-88214"
                autoComplete="off"
              />
            </Field>

            <Field
              label="Proof of payment"
              htmlFor="membership-proof"
              error={fieldErrors.proof}
              optional={!config.proof_required}
              hint={
                config.proof_required
                  ? 'A screenshot or PDF of the payment is required.'
                  : 'Optional. A screenshot or PDF helps the club verify faster.'
              }
            >
              <FileInput
                key={dialogOpen ? 'membership-proof-open' : 'membership-proof-closed'}
                id="membership-proof"
                accept="image/png,image/jpeg,image/webp,application/pdf"
                fileName={proof?.name ?? null}
                onChange={setProof}
                hint="PNG, JPG, WebP or PDF up to 5 MB"
              />
            </Field>

            {proof ? (
              <Field label="What does the upload show?" htmlFor="membership-evidence-kind">
                <Select
                  id="membership-evidence-kind"
                  value={evidenceKind}
                  onChange={(event) => setEvidenceKind(event.target.value as 'screenshot' | 'receipt')}
                >
                  <option value="screenshot">Mobile-money confirmation screenshot</option>
                  <option value="receipt">Agent receipt</option>
                </Select>
              </Field>
            ) : null}

            <Checkbox
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
              label={`I have paid ${PREMIUM_PRICE_LABEL} for ${semester.label} and understand Premium starts only after the club verifies this payment.`}
            />

            {submitError ? (
              <Alert tone="danger" title="Payment not submitted">
                {submitError}
              </Alert>
            ) : null}

            <p className="flex items-start gap-2 text-[0.6875rem] leading-5 text-ink-500">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-400" aria-hidden />
              Pending submissions do not grant Premium. The club reviews the reference against its received payments.
            </p>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}

function paymentMethodLabel(method: string) {
  if (method === 'mobile_money') return 'Mobile money'
  if (method === 'manual') return 'Manual payment'
  if (method === 'cash') return 'Cash'
  if (method === 'bank_transfer') return 'Bank transfer'
  return method.replace(/_/g, ' ')
}

export default Membership
