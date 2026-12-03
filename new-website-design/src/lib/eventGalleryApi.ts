import { apiRequest } from './api'

export type EventLifecycleStatus = 'upcoming' | 'ongoing' | 'completed' | 'cancelled'
export type GalleryStatus =
  | 'not_due'
  | 'awaiting_submission'
  | 'awaiting_review'
  | 'changes_requested'
  | 'published'
  | 'no_photos'

export type GalleryEvent = {
  id: number
  title: string
  starts_at: string | null
  ends_at: string | null
  venue: string | null
  category: string
  status: EventLifecycleStatus
}

export type GalleryPhoto = {
  id: number
  url: string
  caption: string | null
  alt_text: string | null
  position: number
}

export type AdminEventGallery = {
  event: GalleryEvent
  gallery: {
    status: GalleryStatus
    status_label: string
    submitted_at: string | null
    reviewed_at: string | null
    review_note: string | null
    no_photos_reason: string | null
    photo_count: number
    overdue: boolean
    photos: GalleryPhoto[]
  }
  limits: { max_photos: number }
  can: {
    edit: boolean
    submit: boolean
    review: boolean
    resolve_no_photos: boolean
  }
}

export type GalleryTask = {
  event: GalleryEvent
  gallery: {
    status: GalleryStatus
    status_label: string
    photo_count: number
    overdue: boolean
    submitted_at: string | null
  }
  manage_path: string
}

export const eventGalleryApi = {
  tasks: () => apiRequest<{ items: GalleryTask[]; total: number }>('/admin/events/gallery-tasks'),
  detail: (eventId: number | string) =>
    apiRequest<AdminEventGallery>(`/admin/events/${eventId}/gallery`),
  upload: (eventId: number | string, files: File[], captions: string[] = [], altTexts: string[] = []) => {
    const form = new FormData()
    files.forEach((file) => form.append('photos', file))
    form.append('captions', JSON.stringify(captions))
    form.append('alt_texts', JSON.stringify(altTexts))
    return apiRequest<AdminEventGallery>(`/admin/events/${eventId}/gallery/photos`, { method: 'POST', body: form })
  },
  updatePhoto: (eventId: number | string, photoId: number, body: { caption?: string; alt_text?: string }) =>
    apiRequest<AdminEventGallery>(`/admin/events/${eventId}/gallery/photos/${photoId}`, { method: 'PATCH', body }),
  deletePhoto: (eventId: number | string, photoId: number) =>
    apiRequest<AdminEventGallery>(`/admin/events/${eventId}/gallery/photos/${photoId}`, { method: 'DELETE' }),
  reorder: (eventId: number | string, photoIds: number[]) =>
    apiRequest<AdminEventGallery>(`/admin/events/${eventId}/gallery/order`, {
      method: 'POST',
      body: { photo_ids: photoIds },
    }),
  submit: (eventId: number | string) =>
    apiRequest<AdminEventGallery>(`/admin/events/${eventId}/gallery/submit`, { method: 'POST' }),
  review: (eventId: number | string, decision: 'approve' | 'changes_requested', note?: string) =>
    apiRequest<AdminEventGallery>(`/admin/events/${eventId}/gallery/review`, {
      method: 'POST',
      body: { decision, note },
    }),
  noPhotos: (eventId: number | string, reason: string) =>
    apiRequest<AdminEventGallery>(`/admin/events/${eventId}/gallery/no-photos`, {
      method: 'POST',
      body: { reason },
    }),
}
