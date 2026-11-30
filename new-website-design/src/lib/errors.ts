/**
 * One place that turns an API failure into the sentence a member reads.
 *
 * The client never renders `error.message` straight from Flask. Codes the
 * backend already publishes are mapped to product language here; anything
 * unknown falls back to a status-based message. Components can still add a
 * contextual title where they know more about what the member was doing.
 */

export type ErrorKind =
  | 'invalid-credentials'
  | 'auth-required'
  | 'session-expired'
  | 'account-inactive'
  | 'premium'
  | 'forbidden'
  | 'not-found'
  | 'conflict'
  | 'validation'
  | 'rate-limited'
  | 'unavailable'
  | 'network'
  | 'unknown'

export type ErrorPresentation = {
  kind: ErrorKind
  title: string
  message: string
}

type FailureInput = {
  status?: number
  code?: string
  message?: string
}

const BY_CODE: Record<string, ErrorPresentation> = {
  INVALID_CREDENTIALS: {
    kind: 'invalid-credentials',
    title: "We couldn't sign you in",
    message: 'Check your email/username and password, then try again.',
  },
  AUTH_REQUIRED: {
    kind: 'auth-required',
    title: 'Sign in to continue',
    message: 'Sign in to access this feature and continue where you left off.',
  },
  ACCOUNT_INACTIVE: {
    kind: 'account-inactive',
    title: 'This account is unavailable',
    message: 'This account has been deactivated. Contact a club administrator if you need help.',
  },
  MEMBERSHIP_REQUIRED: {
    kind: 'premium',
    title: 'Unlock this with Digital Club Premium',
    message: 'This feature is included with Digital Club Premium.',
  },
  FORBIDDEN: {
    kind: 'forbidden',
    title: "You don't have access to this action",
    message: 'Your account does not have permission to do that. If you think this is a mistake, contact a club administrator.',
  },
  NOT_FOUND: {
    kind: 'not-found',
    title: "We couldn't find that page",
    message: 'The content may have been moved or is no longer available.',
  },
  VALIDATION_ERROR: {
    kind: 'validation',
    title: 'Check the details',
    message: 'Some of the information needs attention. Review the highlighted fields and try again.',
  },
  RATE_LIMITED: {
    kind: 'rate-limited',
    title: 'Please wait a moment',
    message: 'Too many requests have been made. Wait a minute, then try again.',
  },
  INTERNAL_ERROR: {
    kind: 'unavailable',
    title: 'This feature is temporarily unavailable',
    message: "We're having trouble loading this section. Please try again shortly.",
  },
  SERVICE_UNAVAILABLE: {
    kind: 'unavailable',
    title: 'This feature is temporarily unavailable',
    message: "We're having trouble loading this section. Please try again shortly.",
  },
  NETWORK_ERROR: {
    kind: 'network',
    title: 'Check your connection',
    message: 'Check your internet connection and try again.',
  },
  CSRF_UNAVAILABLE: {
    kind: 'unavailable',
    title: 'This feature is temporarily unavailable',
    message: "We couldn't start a secure session. Refresh the page and try again.",
  },
  ORIGIN_NOT_ALLOWED: {
    kind: 'unavailable',
    title: 'This feature is temporarily unavailable',
    message: 'Your session could not be verified. Refresh the page and try again.',
  },
  TURNSTILE_FAILED: {
    kind: 'validation',
    title: 'Human verification did not complete',
    message: 'Complete the human verification, then try again.',
  },
  EMAIL_IN_USE: {
    kind: 'conflict',
    title: 'That email is already registered',
    message: 'Sign in with that email address, or use another one to create an account.',
  },
  TOKEN_EXPIRED: {
    kind: 'validation',
    title: 'This link has expired',
    message: 'Request a new password reset link, then try again.',
  },
  TOKEN_INVALID: {
    kind: 'validation',
    title: 'This link is not valid',
    message: 'Request a new password reset link, then try again.',
  },
  CURRENT_PASSWORD_INVALID: {
    kind: 'validation',
    title: 'Your current password is incorrect',
    message: 'Enter your current password again, then choose a new one.',
  },
  PROFILE_REQUIRED: {
    kind: 'forbidden',
    title: 'Complete your member profile',
    message: 'Add the missing profile details before continuing with this feature.',
  },
  NOT_INSTRUCTOR: {
    kind: 'forbidden',
    title: 'Only the assigned instructor can do this',
    message: 'This session is assigned to another instructor.',
  },
  ALREADY_ENROLLED: {
    kind: 'conflict',
    title: 'You are already entered',
    message: 'This competition already has an entry from you.',
  },
  ALREADY_REGISTERED: {
    kind: 'conflict',
    title: 'You are already registered',
    message: 'There is already a place or registration recorded for you.',
  },
  ALREADY_FOLLOWING: {
    kind: 'conflict',
    title: 'You already follow this member',
    message: 'This member is already in your following list.',
  },
  ALREADY_SUBSCRIBED: {
    kind: 'conflict',
    title: 'You are already subscribed',
    message: 'This address is already on the club mailing list.',
  },
  EVENT_FULL: {
    kind: 'conflict',
    title: 'This event is full',
    message: 'All places for this event have been taken.',
  },
  RSVP_CLOSED: {
    kind: 'conflict',
    title: 'Registration is closed',
    message: 'This event is no longer accepting RSVPs.',
  },
  ENROLLMENT_CLOSED: {
    kind: 'conflict',
    title: 'Entries are closed',
    message: 'New entries are not being accepted for this competition.',
  },
  SUBMISSION_CLOSED: {
    kind: 'conflict',
    title: 'Submissions are closed',
    message: 'The submission window for this competition has closed.',
  },
  NOT_OPEN_YET: {
    kind: 'conflict',
    title: 'Submissions are not open yet',
    message: 'Come back when the submission window opens.',
  },
  YEAR_NOT_ELIGIBLE: {
    kind: 'forbidden',
    title: 'This level is not open to your year',
    message: 'Your year of study is not eligible for this competition level.',
  },
  JUDGE_CANNOT_ENROLL: {
    kind: 'forbidden',
    title: 'Judges cannot enter their own competition',
    message: 'You are assigned as a judge for this competition.',
  },
  JUDGE_CANNOT_SUBMIT: {
    kind: 'forbidden',
    title: 'Judges cannot submit to their own competition',
    message: 'You are assigned as a judge for this competition.',
  },
  TEAM_ENTRY: {
    kind: 'conflict',
    title: 'This is a team entry',
    message: 'Only the team leader can submit for this competition.',
  },
  INELIGIBLE: {
    kind: 'forbidden',
    title: 'You are not eligible for this action',
    message: 'You do not meet the requirements for this election activity.',
  },
  PAYMENT_PENDING: {
    kind: 'conflict',
    title: 'Your payment is being verified',
    message: 'Wait for the club to verify your current payment before submitting another one.',
  },
  SELF_ACTION: {
    kind: 'validation',
    title: 'You cannot do that to yourself',
    message: 'Choose another member for this action.',
  },
  BLOCKED: {
    kind: 'forbidden',
    title: 'This action is not available',
    message: 'One of the accounts involved has blocked this interaction.',
  },
  NOT_FOLLOWING: {
    kind: 'conflict',
    title: 'You do not follow this member',
    message: 'Follow the member before trying that action.',
  },
  SESSION_EXPIRED: {
    kind: 'session-expired',
    title: 'Your session has expired',
    message: 'Please sign in again to continue.',
  },
}

const BY_STATUS: Record<number, ErrorPresentation> = {
  400: {
    kind: 'validation',
    title: 'Check the details',
    message: 'The request could not be completed. Check the information and try again.',
  },
  401: {
    kind: 'auth-required',
    title: 'Sign in to continue',
    message: 'Sign in to access this feature and continue where you left off.',
  },
  403: {
    kind: 'forbidden',
    title: "You don't have access to this action",
    message: 'Your account does not have permission to do that. If you think this is a mistake, contact a club administrator.',
  },
  404: {
    kind: 'not-found',
    title: "We couldn't find that page",
    message: 'The content may have been moved or is no longer available.',
  },
  409: {
    kind: 'conflict',
    title: 'That action could not be completed',
    message: 'Something changed while you were working. Refresh the page and try again.',
  },
  422: {
    kind: 'validation',
    title: 'Check the details',
    message: 'Some of the information needs attention. Review the highlighted fields and try again.',
  },
  429: {
    kind: 'rate-limited',
    title: 'Please wait a moment',
    message: 'Too many requests have been made. Wait a minute, then try again.',
  },
  500: {
    kind: 'unavailable',
    title: 'This feature is temporarily unavailable',
    message: "We're having trouble loading this section. Please try again shortly.",
  },
  502: {
    kind: 'unavailable',
    title: 'This feature is temporarily unavailable',
    message: "We're having trouble loading this section. Please try again shortly.",
  },
  503: {
    kind: 'unavailable',
    title: 'This feature is temporarily unavailable',
    message: "We're having trouble loading this section. Please try again shortly.",
  },
}

/** Map a backend failure to product language. Never returns the raw server text. */
export function describeFailure({ status = 0, code = '' }: FailureInput): ErrorPresentation {
  const byCode = BY_CODE[code.toUpperCase()]
  if (byCode) return byCode
  if (status === 0) return BY_CODE.NETWORK_ERROR
  const byStatus = BY_STATUS[status]
  if (byStatus) return byStatus
  if (status >= 500) return BY_STATUS[500]
  return {
    kind: 'unknown',
    title: 'That action could not be completed',
    message: 'We could not complete that request. Please try again.',
  }
}

export function isPremiumFailure(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'kind' in error &&
    (error as { kind?: string }).kind === 'premium'
  )
}
