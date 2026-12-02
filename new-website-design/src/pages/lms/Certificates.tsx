import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, ExternalLink, ShieldCheck } from 'lucide-react'
import { PageHeader } from '../../components/app/primitives'
import { Badge } from '../../components/ui/badge'
import { ButtonLink } from '../../components/ui/button'
import { EmptyState } from '../../components/ui/misc'
import { Segmented } from '../../components/ui/tabs'
import { DemoTag, formatDate, useLmsLearner } from '../../features/lms/components'
import { useLms } from '../../features/lms/store'

export function Certificates() {
  const learner = useLmsLearner()
  const lms = useLms()
  const [filter, setFilter] = useState<'all' | 'valid' | 'revoked'>('all')

  const mine = lms.certificates.filter((certificate) => certificate.memberId === learner.id)
  const visible = filter === 'all' ? mine : mine.filter((certificate) => certificate.status === filter)
  const valid = mine.filter((certificate) => certificate.status === 'valid').length

  return (
    <>
      <PageHeader
        title="Certificates"
        description="Demonstration credentials issued by KIUT Digital Club in this prototype. Every record is watermarked and verifiable."
        breadcrumbs={[{ label: 'Learning hub', to: '/member/learning' }, { label: 'Certificates' }]}
        badge={<Badge tone="green">{valid} valid</Badge>}
        actions={
          <ButtonLink to="/verify-certificate" variant="outline" size="sm" iconRight={<ExternalLink className="h-3.5 w-3.5" />}>
            Verify a certificate
          </ButtonLink>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Certificate status"
          value={filter}
          onChange={(value) => setFilter(value as 'all' | 'valid' | 'revoked')}
          options={[
            { value: 'all', label: 'All', count: mine.length },
            { value: 'valid', label: 'Valid', count: valid },
            { value: 'revoked', label: 'Revoked', count: mine.length - valid },
          ]}
        />
        <p className="text-[0.6875rem] text-ink-400">Issued only after the final assessment and required practical work.</p>
      </div>

      {visible.length ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {visible.map((certificate) => (
            <article key={certificate.id} className="rounded-lg border border-line bg-surface">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-5 py-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                    <Award className="h-4 w-4" aria-hidden />
                  </span>
                  <div>
                    <p className="text-[0.6875rem] uppercase tracking-[0.08em] text-ink-400">Certificate</p>
                    <p className="text-[0.8125rem] font-semibold text-ink-950">{certificate.courseTitle}</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge tone={certificate.status === 'valid' ? 'green' : 'red'}>
                    {certificate.status === 'valid' ? 'Valid' : 'Revoked'}
                  </Badge>
                  <DemoTag />
                </div>
              </div>
              <div className="px-5 py-3 text-[0.75rem] text-ink-500">
                <p>Issued {formatDate(certificate.issuedAt)} · version {certificate.courseVersion}</p>
                <p className="mt-0.5 font-mono text-[0.6875rem] text-ink-600">{certificate.id}</p>
                {certificate.status === 'revoked' ? (
                  <p className="mt-2 rounded-sm border border-danger-line bg-danger-soft px-2.5 py-1.5 text-[0.75rem] text-danger">
                    Revoked {certificate.revokedAt ? formatDate(certificate.revokedAt) : ''}: {certificate.revokedReason}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-2.5">
                <Link to={`/member/learning/certificates/${certificate.id}`} className="inline-flex items-center gap-1 text-[0.75rem] font-medium text-brand-800 hover:underline">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Open certificate
                </Link>
                <Link to={`/verify-certificate/${certificate.id}`} className="text-[0.6875rem] text-ink-500 hover:underline">
                  Public verification
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Award className="h-6 w-6" aria-hidden />}
          title="No certificates in this view"
          description="Complete every lesson, pass the final assessment and any required practical work to earn a demo certificate."
          action={<ButtonLink to="/member/learning/courses" size="sm">Browse courses</ButtonLink>}
        />
      )}

      <div className="mt-6 rounded-lg border border-line bg-surface-2/50 px-4 py-3 text-[0.75rem] leading-6 text-ink-500">
        <p className="font-medium text-ink-800">About these credentials</p>
        <p className="mt-1">
          Every certificate in this prototype is a demonstration record. It is not a KIUT qualification, an accredited
          certificate or evidence of completing a real course. Verification pages show the demo status and disclose only the
          learner name, course, issue date and status.
        </p>
      </div>
    </>
  )
}

export default Certificates
