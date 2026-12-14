import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Award, CheckCircle2, Search, ShieldAlert, ShieldCheck } from '../../components/ui/icons'
import { Badge } from '../../components/ui/badge'
import { Card, CardBody, CardHeader } from '../../components/ui/card'
import { CertificateDemoNote, formatDate } from '../../features/lms/components'
import { useLms } from '../../features/lms/store'
import { IntroArt, MobileHeroArt } from '../../components/site/heroArt'

/**
 * Public certificate verification. It reads the same demo records as the
 * member area and discloses only what a verification page should.
 */
export function VerifyCertificate() {
  const { certificateId } = useParams()
  const lms = useLms()
  const [query, setQuery] = useState(certificateId ?? '')

  const normalised = (certificateId ?? '').trim()
  const certificate = normalised
    ? lms.certificates.find(
        (entry) => entry.id.toLowerCase() === normalised.toLowerCase() || entry.verificationCode.toLowerCase() === normalised.toLowerCase(),
      )
    : undefined

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/brand/kiut-giraffe-mark.png" alt="" className="h-8 w-8 object-contain" />
            <span className="text-[0.8125rem] font-semibold text-ink-950">KIUT Digital Club</span>
          </Link>
          <Link to="/" className="text-[0.75rem] text-ink-500 hover:text-ink-900">Back to website</Link>
        </div>
      </header>

      <main className="relative isolate mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <div className="hidden lg:block">
          <IntroArt variant="compass" />
        </div>
        <MobileHeroArt page="verify" />
        <div className="relative z-10 mb-6">
          <h1 className="text-[1.5rem] font-semibold tracking-[-0.01em] text-ink-950">Verify a certificate</h1>
          <p className="mt-1 text-[0.8125rem] leading-6 text-ink-500">
            Enter a certificate ID or verification code. This page checks the demonstration records stored in this browser;
            no server lookup is made.
          </p>
        </div>

        <Card className="relative z-10">
          <CardBody>
            <label htmlFor="verification-code" className="text-[0.75rem] font-medium text-ink-700">
              Certificate ID or verification code
            </label>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" aria-hidden />
                <input
                  id="verification-code"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="KIUT-DC-DEMO-2026-1001"
                  className="h-10 w-full rounded-sm border border-ink-200 bg-surface pl-9 pr-3 font-mono text-[0.8125rem] text-ink-900 placeholder:font-sans placeholder:text-ink-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
                />
              </div>
              <Link
                to={query.trim() ? `/verify-certificate/${encodeURIComponent(query.trim())}` : '/verify-certificate'}
                className="inline-flex h-10 items-center justify-center rounded-sm bg-[rgb(var(--btn-primary))] px-4 text-[0.875rem] font-medium text-white hover:bg-[rgb(var(--btn-primary-hover))]"
              >
                Verify
              </Link>
            </div>
            <p className="mt-2 text-[0.6875rem] text-ink-400">
              Demo example: <button type="button" className="font-mono text-brand-800 hover:underline" onClick={() => setQuery('KIUT-DC-DEMO-2026-1001')}>KIUT-DC-DEMO-2026-1001</button>
            </p>
          </CardBody>
        </Card>

        {normalised ? (
          certificate ? (
            <Card className="relative z-10 mt-5">
              <CardHeader
                title="Certificate found"
                description="Demonstration record — not a real qualification."
                action={<Badge tone={certificate.status === 'valid' ? 'green' : 'red'}>{certificate.status === 'valid' ? 'Valid' : 'Revoked'}</Badge>}
              />
              <CardBody className="space-y-4">
                <div className="flex items-start gap-3 rounded-md border border-brand-200 bg-brand-50/60 px-4 py-3">
                  {certificate.status === 'valid' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden />
                  ) : (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden />
                  )}
                  <div>
                    <p className="text-[0.8125rem] font-medium text-ink-900">
                      {certificate.status === 'valid'
                        ? `${certificate.memberName} completed “${certificate.courseTitle}” in the demonstration catalogue.`
                        : 'This demonstration certificate has been revoked and is no longer valid.'}
                    </p>
                    <p className="mt-0.5 text-[0.75rem] text-ink-500">Issuer: KIUT Digital Club (demonstration only)</p>
                  </div>
                </div>

                <dl className="divide-y divide-line/70">
                  {[
                    { label: 'Learner', value: certificate.memberName },
                    { label: 'Course', value: certificate.courseTitle },
                    { label: 'Course version', value: certificate.courseVersion },
                    { label: 'Issued', value: formatDate(certificate.issuedAt) },
                    { label: 'Certificate ID', value: certificate.id },
                    { label: 'Status', value: certificate.status === 'valid' ? 'Valid' : 'Revoked' },
                  ].map((row) => (
                    <div key={row.label} className="flex items-start justify-between gap-6 py-2.5">
                      <dt className="text-[0.8125rem] text-ink-500">{row.label}</dt>
                      <dd className="max-w-[62%] break-words text-right text-[0.8125rem] font-medium text-ink-900">{row.value}</dd>
                    </div>
                  ))}
                </dl>

                {certificate.status === 'revoked' ? (
                  <p className="rounded-sm border border-danger-line bg-danger-soft px-3 py-2 text-[0.75rem] leading-5 text-danger">
                    Revoked {certificate.revokedAt ? formatDate(certificate.revokedAt) : ''}. Reason: {certificate.revokedReason}
                  </p>
                ) : null}

                <CertificateDemoNote />
                <p className="text-[0.6875rem] leading-5 text-ink-400">
                  This page deliberately discloses only the fields needed to verify the record. It does not reveal contact
                  details, other certificates or learning progress.
                </p>
              </CardBody>
            </Card>
          ) : (
            <Card className="relative z-10 mt-5">
              <CardBody className="flex items-start gap-3">
                <Search className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" aria-hidden />
                <div>
                  <p className="text-[0.875rem] font-medium text-ink-900">No certificate matches “{normalised}”</p>
                  <p className="mt-1 text-[0.8125rem] leading-6 text-ink-500">
                    Check the identifier carefully. Demo certificates are stored in the browser that created them, so a record
                    issued in another browser or after a demo reset will not be found here.
                  </p>
                  <Link to="/member/learning/certificates" className="mt-2 inline-block text-[0.8125rem] font-medium text-brand-800 hover:underline">
                    Open my certificates
                  </Link>
                </div>
              </CardBody>
            </Card>
          )
        ) : null}

        <div className="mt-6 flex items-start gap-2 rounded-lg border border-line bg-surface px-4 py-3 text-[0.75rem] leading-6 text-ink-500">
          <Award className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" aria-hidden />
          <p>
            KIUT Digital Club certificates in this prototype are simulated. They carry no academic credit and are not
            accredited by KIUT or any other institution.
          </p>
        </div>

        <p className="mt-6 flex items-center justify-center gap-1.5 text-[0.6875rem] text-ink-400">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
          Demonstration verification service
        </p>
      </main>
    </div>
  )
}

export default VerifyCertificate
