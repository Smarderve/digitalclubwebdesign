import { useState } from 'react'
import { Link } from 'react-router-dom'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from '../../components/ui/icons'
import { PageHeader, MetricRow } from '../../components/app/primitives'
import { Badge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Card } from '../../components/ui/card'
import { TBody, TD, TH, THead, TR, TableWrap } from '../../components/ui/table'
import { useToast } from '../../context/ToastContext'
import { DemoTag, formatDate } from '../../features/lms/components'
import { lmsActions, useLms } from '../../features/lms/store'

export function AdminLearningCertificates() {
  const lms = useLms()
  const { push } = useToast()
  const [revoking, setRevoking] = useState<string | null>(null)
  const [reason, setReason] = useState('')

  const valid = lms.certificates.filter((certificate) => certificate.status === 'valid')
  const revoked = lms.certificates.filter((certificate) => certificate.status === 'revoked')
  const target = lms.certificates.find((certificate) => certificate.id === revoking)

  return (
    <>
      <PageHeader
        title="Certificates"
        description="Issued demonstration credentials. Revocation requires a reason and never deletes the record."
        breadcrumbs={[{ label: 'Learning management', to: '/admin/learning' }, { label: 'Certificates' }]}
      />

      <MetricRow
        items={[
          { label: 'Issued', value: lms.certificates.length, hint: 'All time, demo records' },
          { label: 'Valid', value: valid.length, hint: 'Verifiable now' },
          { label: 'Revoked', value: revoked.length, hint: 'Retained with reason' },
          { label: 'Courses issuing', value: new Set(lms.certificates.map((certificate) => certificate.courseId)).size, hint: 'Across the catalogue' },
        ]}
      />

      <Card className="mt-5">
        <TableWrap>
          <THead>
            <TR>
              <TH>Certificate</TH>
              <TH>Learner</TH>
              <TH>Course</TH>
              <TH>Issued</TH>
              <TH>Status</TH>
              <TH>Actions</TH>
            </TR>
          </THead>
          <TBody>
            {lms.certificates.map((certificate) => (
              <TR key={certificate.id}>
                <TD>
                  <span className="block font-mono text-[0.75rem] text-ink-800">{certificate.id}</span>
                  <span className="text-[0.6875rem] text-ink-400">v{certificate.courseVersion}</span>
                </TD>
                <TD className="text-ink-800">{certificate.memberName}</TD>
                <TD className="text-ink-700">{certificate.courseTitle}</TD>
                <TD className="whitespace-nowrap text-[0.75rem] text-ink-500">{formatDate(certificate.issuedAt, { day: 'numeric', month: 'short' })}</TD>
                <TD><Badge tone={certificate.status === 'valid' ? 'green' : 'red'}>{certificate.status}</Badge></TD>
                <TD>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/verify-certificate/${certificate.id}`} className="text-[0.75rem] text-brand-800 hover:underline">Verify</Link>
                    {certificate.status === 'valid' ? (
                      <Button
                        size="xs"
                        variant="dangerSoft"
                        onClick={() => {
                          setRevoking(certificate.id)
                          setReason('')
                        }}
                      >
                        Revoke
                      </Button>
                    ) : (
                      <span className="text-[0.6875rem] text-ink-400">{certificate.revokedAt ? formatDate(certificate.revokedAt) : ''}</span>
                    )}
                  </div>
                </TD>
              </TR>
            ))}
          </TBody>
        </TableWrap>
      </Card>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-[0.6875rem] text-ink-400">
        <DemoTag />
        <span>Every record here is a simulated credential, not an official KIUT Digital Club certificate.</span>
      </div>

      <Dialog.Root open={Boolean(revoking)} onOpenChange={(open) => !open && setRevoking(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[75] bg-ink-950/40" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-[80] w-[min(92vw,440px)] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-line bg-surface p-5 shadow-float focus:outline-none">
            <div className="flex items-start justify-between gap-3">
              <Dialog.Title className="text-[0.9375rem] font-semibold text-ink-950">Revoke demo certificate</Dialog.Title>
              <Dialog.Close aria-label="Close" className="rounded-full p-1 text-ink-500 hover:bg-ink-100">
                <X className="h-4 w-4" aria-hidden />
              </Dialog.Close>
            </div>
            <p className="mt-2 text-[0.8125rem] leading-6 text-ink-600">
              {target ? `${target.id} · ${target.memberName} · ${target.courseTitle}` : ''}
            </p>
            <label className="mt-3 block text-[0.75rem] font-medium text-ink-700">
              Reason (required)
              <textarea
                rows={3}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Why is this credential no longer valid?"
                className="mt-1 w-full rounded-sm border border-ink-200 bg-surface px-3 py-2 text-[0.8125rem] text-ink-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </label>
            <p className="mt-2 text-[0.6875rem] leading-5 text-ink-400">
              The record stays in history with the reason, actor and timestamp. A reversal entry is written to the point ledger.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Dialog.Close asChild>
                <Button variant="ghost" size="sm">Cancel</Button>
              </Dialog.Close>
              <Button
                variant="danger"
                size="sm"
                disabled={!reason.trim()}
                onClick={() => {
                  if (!revoking) return
                  const result = lmsActions.revokeCertificate(revoking, reason)
                  push({ tone: result.ok ? 'success' : 'error', title: result.ok ? 'Certificate revoked' : 'Could not revoke', description: result.message })
                  if (result.ok) setRevoking(null)
                }}
              >
                Revoke certificate
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  )
}

export default AdminLearningCertificates
