import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUp, ArrowDown, Images, RefreshCw, Trash2 } from '../../components/ui/icons'
import { PageHeader } from '../../components/app/primitives'
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Field,
  FileInput,
  Input,
  StatusText,
  Textarea,
} from '../../components/ui'
import { useToast } from '../../context/ToastContext'
import { ApiError } from '../../lib/api'
import {
  eventGalleryApi,
  type AdminEventGallery,
  type GalleryPhoto,
} from '../../lib/eventGalleryApi'
import { formatDate } from '../../lib/utils'

function statusTone(status: string) {
  if (status === 'published') return 'green' as const
  if (status === 'changes_requested') return 'red' as const
  if (status === 'awaiting_review') return 'amber' as const
  if (status === 'no_photos') return 'neutral' as const
  return 'outline' as const
}

export function AdminEventGallery() {
  const { eventId = '' } = useParams()
  const { push } = useToast()
  const [data, setData] = useState<AdminEventGallery | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [files, setFiles] = useState<File[]>([])
  const [previews, setPreviews] = useState<string[]>([])
  const [uploading, setUploading] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [reviewNote, setReviewNote] = useState('')
  const [noPhotosReason, setNoPhotosReason] = useState('')
  const [captions, setCaptions] = useState<Record<number, { caption: string; alt: string }>>({})

  const load = useCallback(async () => {
    setError(null)
    try {
      const next = await eventGalleryApi.detail(eventId)
      setData(next)
      setCaptions(
        Object.fromEntries(
          next.gallery.photos.map((photo) => [
            photo.id,
            { caption: photo.caption ?? '', alt: photo.alt_text ?? '' },
          ]),
        ),
      )
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'This gallery could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [eventId])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file))
    setPreviews(urls)
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [files])

  const photos = data?.gallery.photos ?? []
  const missingMetadata = useMemo(
    () => photos.some((photo) => !(captions[photo.id]?.caption ?? '').trim() || !(captions[photo.id]?.alt ?? '').trim()),
    [photos, captions],
  )

  async function run(label: string, action: () => Promise<AdminEventGallery>) {
    setBusy(label)
    try {
      const next = await action()
      setData(next)
      setCaptions(
        Object.fromEntries(
          next.gallery.photos.map((photo) => [
            photo.id,
            { caption: photo.caption ?? '', alt: photo.alt_text ?? '' },
          ]),
        ),
      )
      return next
    } catch (err) {
      push({
        tone: 'error',
        title: 'That action did not complete',
        description: err instanceof ApiError ? err.message : 'Check your connection and try again.',
      })
      return null
    } finally {
      setBusy(null)
    }
  }

  async function upload() {
    if (!files.length) return
    setUploading(true)
    const result = await run('upload', () => eventGalleryApi.upload(eventId, files))
    setUploading(false)
    if (result) {
      setFiles([])
      push({ tone: 'success', title: 'Photographs uploaded', description: 'Add captions and alt text, then submit for review.' })
    }
  }

  async function savePhoto(photo: GalleryPhoto) {
    const values = captions[photo.id]
    if (!values) return
    await run(`photo-${photo.id}`, () =>
      eventGalleryApi.updatePhoto(eventId, photo.id, { caption: values.caption, alt_text: values.alt }),
    )
  }

  async function move(photo: GalleryPhoto, direction: -1 | 1) {
    const ids = photos.map((row) => row.id)
    const index = ids.indexOf(photo.id)
    const target = index + direction
    if (target < 0 || target >= ids.length) return
    ;[ids[index], ids[target]] = [ids[target], ids[index]]
    await run('order', () => eventGalleryApi.reorder(eventId, ids))
  }

  return (
    <>
      <Link to="/admin/events" className="mb-4 inline-flex items-center gap-1.5 text-[0.75rem] font-medium text-ink-500 hover:text-ink-900">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
        Events
      </Link>

      <PageHeader
        title={data ? `Event photos — ${data.event.title}` : 'Event photos'}
        description={
          data
            ? `${data.event.starts_at ? formatDate(data.event.starts_at) : 'Date not recorded'} · ${data.event.venue ?? 'Venue not recorded'}`
            : 'Post-event photograph submission and review.'
        }
        actions={
          <div className="flex items-center gap-2">
            {data ? <StatusText tone={statusTone(data.gallery.status)}>{data.gallery.status_label}</StatusText> : null}
            <Button variant="outline" size="sm" iconLeft={<RefreshCw className="h-3.5 w-3.5" />} onClick={() => void load()}>
              Refresh
            </Button>
          </div>
        }
      />

      {error ? (
        <Alert tone="danger" title="Gallery unavailable">
          {error}
        </Alert>
      ) : null}

      {loading && !data ? (
        <Card><CardBody><p role="status" className="py-8 text-center text-[0.8125rem] text-ink-400">Loading the gallery…</p></CardBody></Card>
      ) : data ? (
        <div className="space-y-5">
          {data.gallery.overdue ? (
            <Alert tone="warning" title="This photo submission is overdue">
              This event ended more than a week ago and its gallery is still {data.gallery.status_label.toLowerCase()}.
            </Alert>
          ) : null}

          {data.gallery.status === 'changes_requested' && data.gallery.review_note ? (
            <Alert tone="danger" title="Changes were requested">
              {data.gallery.review_note}
            </Alert>
          ) : null}

          {data.gallery.status === 'published' ? (
            <Alert tone="success" title="Gallery published">
              {data.gallery.photo_count} photograph{data.gallery.photo_count === 1 ? '' : 's'} are visible on the public event page.
            </Alert>
          ) : null}

          {data.gallery.status === 'no_photos' ? (
            <Alert tone="info" title="No photographs recorded">
              {data.gallery.no_photos_reason || 'An administrator recorded that no photographs were available.'}
            </Alert>
          ) : null}

          {data.can.edit ? (
            <Card>
              <CardHeader
                title="Add photographs"
                description={`JPG, PNG or WebP up to 8 MB each, ${data.limits.max_photos} per event. Nothing becomes public until a reviewer publishes the gallery.`}
              />
              <CardBody className="space-y-4">
                <Field label="Photographs" htmlFor="gallery-files">
                  <FileInput
                    key={files.length === 0 ? 'empty' : 'selected'}
                    id="gallery-files"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    fileName={files.length ? `${files.length} selected` : null}
                    onFilesChange={setFiles}
                    hint="Select several photographs at once"
                  />
                </Field>

                {previews.length ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {previews.map((url, index) => (
                      <figure key={url} className="overflow-hidden rounded-md border border-line">
                        <img src={url} alt="" className="aspect-[4/3] w-full object-cover" />
                        <figcaption className="flex items-center justify-between gap-2 px-2 py-1.5 text-[0.6875rem] text-ink-500">
                          <span className="truncate">{files[index]?.name}</span>
                          <button
                            type="button"
                            onClick={() => setFiles((current) => current.filter((_, position) => position !== index))}
                            className="font-medium text-danger hover:underline"
                          >
                            Remove
                          </button>
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                ) : null}

                <div className="flex justify-end">
                  <Button size="sm" loading={uploading} disabled={!files.length} onClick={() => void upload()} iconLeft={<Images className="h-3.5 w-3.5" />}>
                    Upload {files.length ? `${files.length} photograph${files.length === 1 ? '' : 's'}` : 'photographs'}
                  </Button>
                </div>
              </CardBody>
            </Card>
          ) : null}

          <Card>
            <CardHeader
              title={`Photographs (${photos.length})`}
              description={data.can.edit ? 'Every photograph needs a caption and alt text before submission.' : undefined}
            />
            {photos.length ? (
              <CardBody className="space-y-4">
                {photos.map((photo, index) => (
                  <div key={photo.id} className="grid gap-4 rounded-lg border border-line p-3 sm:grid-cols-[160px_1fr]">
                    <img src={photo.url} alt={photo.alt_text ?? ''} className="aspect-[4/3] w-full rounded-md object-cover" />
                    <div className="min-w-0 space-y-2">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <Field label="Caption" htmlFor={`caption-${photo.id}`}>
                          <Input
                            id={`caption-${photo.id}`}
                            value={captions[photo.id]?.caption ?? ''}
                            disabled={!data.can.edit}
                            onChange={(event) =>
                              setCaptions((current) => ({
                                ...current,
                                [photo.id]: { ...current[photo.id], caption: event.target.value },
                              }))
                            }
                            onBlur={() => data.can.edit && void savePhoto(photo)}
                            placeholder="Who or what is in this photograph?"
                          />
                        </Field>
                        <Field label="Alt text" htmlFor={`alt-${photo.id}`}>
                          <Input
                            id={`alt-${photo.id}`}
                            value={captions[photo.id]?.alt ?? ''}
                            disabled={!data.can.edit}
                            onChange={(event) =>
                              setCaptions((current) => ({
                                ...current,
                                [photo.id]: { ...current[photo.id], alt: event.target.value },
                              }))
                            }
                            onBlur={() => data.can.edit && void savePhoto(photo)}
                            placeholder="Describe the image for screen readers"
                          />
                        </Field>
                      </div>
                      {data.can.edit ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <Button size="xs" variant="outline" disabled={index === 0 || busy !== null} onClick={() => void move(photo, -1)} iconLeft={<ArrowUp className="h-3 w-3" />}>
                            Move up
                          </Button>
                          <Button size="xs" variant="outline" disabled={index === photos.length - 1 || busy !== null} onClick={() => void move(photo, 1)} iconLeft={<ArrowDown className="h-3 w-3" />}>
                            Move down
                          </Button>
                          <Button
                            size="xs"
                            variant="ghost"
                            disabled={busy !== null}
                            iconLeft={<Trash2 className="h-3 w-3" />}
                            onClick={() => void run('remove', () => eventGalleryApi.deletePhoto(eventId, photo.id))}
                          >
                            Remove
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ))}
              </CardBody>
            ) : (
              <CardBody>
                <EmptyState
                  compact
                  title={data.gallery.status === 'no_photos' ? 'No photographs for this event' : 'No photographs uploaded yet'}
                  description="The event page stays public while its photographs are prepared."
                />
              </CardBody>
            )}
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader title="Submission" description="Sending the gallery moves it to an authorised reviewer." />
              <CardBody className="space-y-3">
                {data.can.submit ? (
                  <>
                    {missingMetadata && photos.length ? (
                      <p className="text-[0.75rem] text-warning">Add a caption and alt text to every photograph first.</p>
                    ) : null}
                    <Button
                      size="sm"
                      loading={busy === 'submit'}
                      disabled={!photos.length || missingMetadata}
                      onClick={async () => {
                        const next = await run('submit', () => eventGalleryApi.submit(eventId))
                        if (next) push({ tone: 'success', title: 'Submitted for review' })
                      }}
                    >
                      Submit for review
                    </Button>
                  </>
                ) : (
                  <p className="text-[0.75rem] text-ink-500">
                    {data.gallery.status === 'awaiting_review'
                      ? 'Waiting for a reviewer. Editing is locked until the review finishes.'
                      : data.gallery.status === 'published'
                        ? `Published${data.gallery.reviewed_at ? ` on ${formatDate(data.gallery.reviewed_at)}` : ''}.`
                        : 'No submission action is available in this state.'}
                  </p>
                )}
              </CardBody>
            </Card>

            {data.can.review ? (
              <Card>
                <CardHeader title="Review" description="Approve to publish, or explain what must change." />
                <CardBody className="space-y-3">
                  <Field label="Reviewer note" htmlFor="gallery-review-note" optional>
                    <Textarea
                      id="gallery-review-note"
                      rows={2}
                      value={reviewNote}
                      onChange={(event) => setReviewNote(event.target.value)}
                      placeholder="Required when requesting changes"
                    />
                  </Field>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      loading={busy === 'approve'}
                      onClick={async () => {
                        const next = await run('approve', () => eventGalleryApi.review(eventId, 'approve', reviewNote))
                        if (next) push({ tone: 'success', title: 'Gallery published' })
                      }}
                    >
                      Approve and publish
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      loading={busy === 'changes'}
                      disabled={!reviewNote.trim()}
                      onClick={async () => {
                        const next = await run('changes', () => eventGalleryApi.review(eventId, 'changes_requested', reviewNote))
                        if (next) push({ tone: 'info', title: 'Changes requested' })
                      }}
                    >
                      Request changes
                    </Button>
                  </div>
                </CardBody>
              </Card>
            ) : null}
          </div>

          {data.can.resolve_no_photos ? (
            <Card>
              <CardHeader
                title="No photographs available"
                description="Use this only when none exist. The reason is recorded against your account and stays in the audit trail."
              />
              <CardBody className="space-y-3">
                <Field label="Explanation" htmlFor="gallery-no-photos" required>
                  <Textarea
                    id="gallery-no-photos"
                    rows={2}
                    value={noPhotosReason}
                    onChange={(event) => setNoPhotosReason(event.target.value)}
                    placeholder="Why were no photographs taken?"
                  />
                </Field>
                <Button
                  size="sm"
                  variant="outline"
                  loading={busy === 'no-photos'}
                  disabled={noPhotosReason.trim().length < 10}
                  onClick={async () => {
                    const next = await run('no-photos', () => eventGalleryApi.noPhotos(eventId, noPhotosReason.trim()))
                    if (next) push({ tone: 'info', title: 'Recorded: no photographs available' })
                  }}
                >
                  Record “no photos available”
                </Button>
              </CardBody>
            </Card>
          ) : null}
        </div>
      ) : null}
    </>
  )
}

export default AdminEventGallery
