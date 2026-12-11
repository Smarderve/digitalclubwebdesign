import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Award, Download, ExternalLink, ShieldCheck } from '../../components/ui/icons'
import { Alert } from '../../components/ui/misc'
import { Badge, StatusText } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Card, CardBody, CardHeader } from '../../components/ui/card'
import { CertificateDemoNote, DemoTag, formatDate } from '../../features/lms/components'
import { useLms } from '../../features/lms/store'

export function CertificateDetail() {
  const { certificateId } = useParams()
  const lms = useLms()
  const certificate = lms.certificates.find((entry) => entry.id === certificateId)

  if (!certificate) {
    return (
      <Alert tone="danger" title="Certificate not found">
        This record is not part of the demonstration data. <Link to="/member/learning/certificates" className="underline">Back to certificates</Link>
      </Alert>
    )
  }

  const verifyUrl = `${window.location.origin}/verify-certificate/${certificate.id}`

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-[0.75rem]">
        <Link to="/member/learning/certificates" className="inline-flex items-center gap-1 text-brand-800 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> All certificates
        </Link>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" iconLeft={<Download className="h-3.5 w-3.5" />} onClick={() => window.print()}>
            Download / print
          </Button>
          <a
            href={verifyUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-ink-200 bg-surface px-3 text-small font-medium text-ink-800 hover:bg-ink-50"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Verification page
          </a>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-lg border-2 border-brand-700/30 bg-surface p-6 sm:p-10">
        <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="rotate-[-24deg] select-none text-[2rem] font-bold uppercase tracking-[0.2em] text-brand-700/[0.06] sm:text-[3rem]">
            Demo — not a real certificate
          </span>
        </div>

        <div className="relative mx-auto max-w-2xl text-center">
          <div className="flex items-center justify-center gap-2">
            <img src="/brand/kiut-giraffe-mark.png" alt="" className="h-9 w-9 object-contain" />
            <div className="text-left">
              <p className="text-[0.8125rem] font-semibold text-ink-950">KIUT Digital Club</p>
              <p className="text-[0.625rem] uppercase tracking-[0.12em] text-ink-400">Learning Hub · demonstration</p>
            </div>
          </div>

          <p className="mt-7 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-ink-400">
            Certificate of completion
          </p>
          <p className="mt-3 text-[0.75rem] text-ink-500">This demonstration certificate records that</p>
          <p className="mt-1 text-[1.5rem] font-semibold leading-tight text-ink-950">{certificate.memberName}</p>
          <p className="mt-3 text-[0.75rem] text-ink-500">completed the demonstration course</p>
          <p className="mt-1 text-[1.1rem] font-medium leading-snug text-brand-900">{certificate.courseTitle}</p>

          <div className="mx-auto mt-6 grid max-w-md grid-cols-2 gap-4 border-t border-line pt-4 text-left">
            <div>
              <p className="text-[0.625rem] uppercase tracking-[0.1em] text-ink-400">Issued</p>
              <p className="text-[0.8125rem] text-ink-800">{formatDate(certificate.issuedAt)}</p>
            </div>
            <div>
              <p className="text-[0.625rem] uppercase tracking-[0.1em] text-ink-400">Course version</p>
              <p className="text-[0.8125rem] text-ink-800">{certificate.courseVersion}</p>
            </div>
            <div>
              <p className="text-[0.625rem] uppercase tracking-[0.1em] text-ink-400">Certificate ID</p>
              <p className="break-all font-mono text-[0.6875rem] text-ink-700">{certificate.id}</p>
            </div>
            <div>
              <p className="text-[0.625rem] uppercase tracking-[0.1em] text-ink-400">Status</p>
              <p className="text-[0.8125rem] font-medium text-ink-800">{certificate.status === 'valid' ? 'Valid' : 'Revoked'}</p>
            </div>
          </div>

          <div className="mt-6 flex flex-col items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-sm border border-dashed border-ink-300 px-4 py-2 text-[0.6875rem] text-ink-500">
              <QrPattern seed={certificate.verificationCode} />
              <span>
                Demo verification code
                <span className="ml-1 font-mono text-ink-700">{certificate.verificationCode}</span>
              </span>
            </div>
            <p className="break-all text-[0.625rem] text-ink-400">{verifyUrl}</p>
          </div>

          <div className="mt-6 flex items-center justify-center">
            <Badge tone="sample">DEMO — NOT A REAL CERTIFICATE</Badge>
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Verification" description="What the public page discloses." />
          <CardBody className="space-y-3 text-[0.8125rem] leading-6 text-ink-600">
            <p>
              The verification page shows the learner's display name, course title, course version, issue date and status. It
              does not expose contact details, other certificates or learning progress.
            </p>
            <Link to={`/verify-certificate/${certificate.id}`} className="inline-flex items-center gap-1 font-medium text-brand-800 hover:underline">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Open the verification page
            </Link>
            <CertificateDemoNote />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Record" action={<DemoTag />} />
          <CardBody className="space-y-2 text-[0.8125rem] text-ink-600">
            <p className="flex items-center justify-between gap-3"><span>Issuer</span><span className="font-medium text-ink-900">KIUT Digital Club (demo)</span></p>
            <p className="flex items-center justify-between gap-3"><span>Course</span><span className="text-right font-medium text-ink-900">{certificate.courseTitle}</span></p>
            <p className="flex items-center justify-between gap-3"><span>Version</span><span className="font-medium text-ink-900">{certificate.courseVersion}</span></p>
            <p className="flex items-center justify-between gap-3"><span>Status</span><StatusText tone={certificate.status === 'valid' ? 'green' : 'red'}>{certificate.status}</StatusText></p>
            {certificate.status === 'revoked' ? (
              <div className="rounded-sm border border-danger-line bg-danger-soft px-3 py-2 text-[0.75rem] leading-5 text-danger">
                Revoked {certificate.revokedAt ? formatDate(certificate.revokedAt) : ''} by {certificate.revokedBy}.
                <br />
                Reason: {certificate.revokedReason}
              </div>
            ) : null}
          </CardBody>
        </Card>
      </div>

      <p className="mt-5 flex items-start gap-1.5 text-[0.6875rem] leading-5 text-ink-400">
        <Award className="mt-px h-3 w-3 shrink-0" aria-hidden />
        A revoked certificate stays in the record with its reason, actor and timestamp; it is never deleted.
      </p>
    </>
  )
}

function QrPattern({ seed }: { seed: string }) {
  const cells: boolean[] = []
  let hash = 0
  for (let index = 0; index < seed.length; index += 1) hash = (hash * 31 + seed.charCodeAt(index)) % 100003
  for (let index = 0; index < 49; index += 1) {
    hash = (hash * 17 + 13) % 100003
    cells.push(hash % 3 !== 0)
  }
  return (
    <svg width="44" height="44" viewBox="0 0 7 7" role="img" aria-label="Decorative demo QR placeholder" className="shrink-0">
      <rect width="7" height="7" fill="white" />
      {cells.map((filled, index) =>
        filled ? (
          <rect key={index} x={index % 7} y={Math.floor(index / 7)} width="1" height="1" fill="rgb(var(--ink-900))" />
        ) : null,
      )}
    </svg>
  )
}

export default CertificateDetail
