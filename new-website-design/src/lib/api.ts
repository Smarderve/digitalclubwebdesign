/**
 * The one place the browser talks to `/api/v1`.
 *
 * Everything here is same-origin: the session cookie is the Flask-Login cookie
 * the Jinja site already uses, and the CSRF token is the session-bound token
 * from `GET /auth/csrf`. No token is ever written to localStorage, so a stolen
 * script cannot lift an identity out of browser storage.
 *
 * Responses use the envelope described in app/api/responses.py:
 *   success: { data, meta }
 *   failure: { error: { code, message, details }, meta }
 */

import { describeFailure } from './errors'
import type { MemberAvatar } from './avatar'
import type { ErrorKind } from './errors'
import {
  isPreviewPath,
  PREVIEW_BLOCKED_MESSAGE,
  PREVIEW_MISSING_MESSAGE,
  servePreview,
} from './previewData'

export type FieldErrors = Record<string, string>

export class ApiError extends Error {
  readonly code: string
  readonly status: number
  readonly details: FieldErrors
  /** Product-level category used by the shared dialog host. */
  readonly kind: ErrorKind
  readonly title: string
  /** The server's own words, kept for diagnostics and never rendered directly. */
  readonly serverMessage: string

  constructor(
    message: string,
    code: string,
    status: number,
    details: FieldErrors = {},
    meta: { kind?: ErrorKind; title?: string; serverMessage?: string } = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.details = details
    this.kind = meta.kind ?? 'unknown'
    this.title = meta.title ?? 'That action could not be completed'
    this.serverMessage = meta.serverMessage ?? message
  }
}

function networkError() {
  const failure = describeFailure({ status: 0, code: 'NETWORK_ERROR' })
  return new ApiError(failure.message, 'NETWORK_ERROR', 0, {}, failure)
}

/** Set once the browser has seen a real session, so a later 401 is an expiry. */
let sessionEstablished = false

export function markSessionEstablished(value: boolean) {
  sessionEstablished = value
}

function emitGlobalError(error: ApiError, path: string) {
  if (typeof window === 'undefined') return
  if (error.kind === 'premium') {
    window.dispatchEvent(new CustomEvent('kiut:premium-required'))
    return
  }
  if (error.status === 401 && path !== '/auth/login' && sessionEstablished) {
    window.dispatchEvent(new CustomEvent('kiut:session-expired'))
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  body?: unknown
  /** Retry once with a fresh token when the session-bound token expired. */
  retryOnCsrfFailure?: boolean
  /** Return the whole envelope (`{data, meta}`) instead of just `data`. */
  envelope?: boolean
}

let csrfToken: string | null = null

async function readToken(force = false) {
  if (csrfToken && !force) return csrfToken
  let response: Response
  try {
    response = await fetch('/api/v1/auth/csrf', {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    })
  } catch {
    throw networkError()
  }
  if (!response.ok) {
    const failure = describeFailure({ status: response.status, code: 'CSRF_UNAVAILABLE' })
    throw new ApiError(
      failure.message,
      'CSRF_UNAVAILABLE',
      response.status,
      {},
      failure,
    )
  }
  const body = await response.json()
  csrfToken = body.data.csrf_token as string
  return csrfToken
}

/** Forget the cached token (after sign-in the server issues a new one). */
export function setCsrfToken(token: string | null) {
  csrfToken = token
}

/**
 * Public dashboard previews answer from local sample records.
 *
 * The preview never talks to the server: reads are served from `previewData`,
 * writes are refused with a plain explanation, and the one identity question
 * (`/me`) reports "no session" so nothing looks signed in.
 */
function previewRequest<T>(path: string, options: RequestOptions): T {
  const method = options.method ?? 'GET'
  const result = servePreview(path, method, options.envelope === true)
  if (result.ok) return result.value as T

  if (result.reason === 'unauthenticated') {
    throw new ApiError('You are browsing a demonstration preview.', 'UNAUTHENTICATED', 401, {}, {
      kind: 'auth-required',
      title: 'No session in the preview',
    })
  }

  const message = result.reason === 'blocked' ? PREVIEW_BLOCKED_MESSAGE : PREVIEW_MISSING_MESSAGE
  const error = new ApiError(message, 'DEMO_PREVIEW', 403, {}, {
    kind: 'unknown',
    title:
      result.reason === 'blocked'
        ? 'Not available in the demo preview'
        : 'Not part of the demo data',
    serverMessage: message,
  })
  if (result.reason === 'blocked' && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('kiut:demo-blocked', { detail: message }))
  }
  throw error
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (isPreviewPath()) return previewRequest<T>(path, options)

  const { method = 'GET', body, retryOnCsrfFailure = true } = options
  const needsToken = method !== 'GET'
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined && !isFormData) headers['Content-Type'] = 'application/json'
  if (needsToken) headers['X-CSRF-Token'] = await readToken()

  let response: Response
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      credentials: 'same-origin',
      headers,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    })
  } catch {
    throw networkError()
  }

  if (response.status === 204) return undefined as T

  let payload: { data?: T; error?: { code: string; message: string; details?: FieldErrors } } | null = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    const code = payload?.error?.code ?? 'INTERNAL_ERROR'
    if (code === 'CSRF_TOKEN_INVALID' && needsToken && retryOnCsrfFailure) {
      await readToken(true)
      return apiRequest<T>(path, { ...options, retryOnCsrfFailure: false })
    }
    const serverMessage = payload?.error?.message ?? ''
    const failure = describeFailure({ status: response.status, code, message: serverMessage })
    const error = new ApiError(
      failure.message,
      code,
      response.status,
      payload?.error?.details ?? {},
      { ...failure, serverMessage },
    )
    emitGlobalError(error, path)
    throw error
  }

  if (options.envelope) return payload as T
  return (payload?.data ?? null) as T
}

export type MeResponse = {
  user: {
    id: number
    full_name: string
    email: string
    username: string
    role: 'student' | 'quizmaster' | 'admin'
    status: 'approved' | 'pending' | 'inactive'
    is_super_admin: boolean
    avatar?: MemberAvatar | null
  }
  member: null | {
    id: number
    member_number: string | null
    course: string | null
    year: string | null
    status: string | null
  }
  profile_completion: { required: boolean; missing_fields: string[]; percent: number }
  capabilities: string[]
}

export type LoginResponse = {
  user: MeResponse['user']
  csrf_token: string
}

export const api = {
  me: () => apiRequest<MeResponse>('/me'),

  /** Prepare the admin's private member profile before opening /member. */
  ensureMemberView: () => apiRequest<MeResponse>('/me/member-view', { method: 'POST', body: {} }),

  login: (input: { identifier: string; password: string; remember: boolean; turnstileToken: string }) =>
    apiRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      body: {
        identifier: input.identifier,
        password: input.password,
        remember: input.remember,
        turnstile_token: input.turnstileToken,
      },
    }),

  logout: () => apiRequest<void>('/auth/logout', { method: 'POST', body: {} }),

  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest<void>('/me/password', {
      method: 'POST',
      body: { current_password: currentPassword, new_password: newPassword },
    }),

  register: (input: {
    fullName: string
    email: string
    password: string
    phone: string
    course: string
    year: string
    gender: 'male' | 'female' | 'rather_not_say'
    turnstileToken: string
  }) =>
    apiRequest<{ user: { id: number; email: string; status: 'approved'; can_sign_in: boolean } }>(
      '/auth/register',
      {
        method: 'POST',
        body: {
          full_name: input.fullName,
          email: input.email,
          password: input.password,
          phone: input.phone,
          course: input.course,
          year: input.year,
          gender: input.gender,
          turnstile_token: input.turnstileToken,
        },
      },
    ),

  forgotPassword: (email: string, turnstileToken: string) =>
    apiRequest<{ accepted: boolean }>('/auth/password/forgot', {
      method: 'POST',
      body: { email, turnstile_token: turnstileToken },
    }),

  resetPassword: (token: string, password: string) =>
    apiRequest<void>('/auth/password/reset', {
      method: 'POST',
      body: { token, password },
    }),
}

/**
 * Cloudflare Turnstile site key (public by design). Local development falls back
 * to Cloudflare's published always-pass test key, which pairs with the test
 * secret already in local-dev/backend.env.example. Production must set
 * VITE_TURNSTILE_SITE_KEY at build time; an empty key blocks sign-in rather than
 * skipping verification.
 */
const configuredTurnstileKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '') as string
export const TURNSTILE_SITE_KEY =
  configuredTurnstileKey || (import.meta.env.DEV ? '1x00000000000000000000AA' : '')
