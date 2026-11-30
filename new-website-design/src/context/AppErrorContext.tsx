import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  BookOpenCheck,
  ChartLineUp,
  Crown,
  FolderGit2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
} from '../components/ui/icons'
import { Button, Dialog, DialogContent } from '../components/ui'
import { ApiError } from '../lib/api'
import { describeFailure } from '../lib/errors'
import { homeForRole, useAuth } from './AuthContext'

type AccessScope = 'admin' | 'quizmaster' | 'general'

type DialogState =
  | { kind: 'premium' }
  | { kind: 'role'; scope: AccessScope }
  | { kind: 'session' }
  | {
      kind: 'message'
      title: string
      description: string
      retry?: () => void
      showHome?: boolean
    }

type ShowErrorOptions = {
  title?: string
  description?: string
  retry?: () => void
}

type AppErrorContextValue = {
  /** Show the right dialog for an API failure. Returns true when handled globally. */
  showError: (error: unknown, options?: ShowErrorOptions) => void
  showPremium: () => void
  showRoleDenied: (scope?: AccessScope) => void
  showSessionExpired: () => void
}

const AppErrorContext = createContext<AppErrorContextValue | null>(null)

const PREMIUM_BENEFITS = [
  { label: 'Full Learning Hub access', Icon: BookOpenCheck },
  { label: 'Exclusive workshops and training', Icon: Sparkles },
  { label: 'Premium competitions and hackathons', Icon: Trophy },
  { label: 'Guided practical projects', Icon: FolderGit2 },
  { label: 'Advanced learning analytics', Icon: ChartLineUp },
]

export function AppErrorProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [dialog, setDialog] = useState<DialogState | null>(null)

  const close = useCallback(() => setDialog(null), [])

  const showPremium = useCallback(() => setDialog({ kind: 'premium' }), [])

  const showSessionExpired = useCallback(() => setDialog({ kind: 'session' }), [])

  const showRoleDenied = useCallback((scope: AccessScope = 'general') => {
    setDialog({ kind: 'role', scope })
  }, [])

  const showError = useCallback(
    (error: unknown, options: ShowErrorOptions = {}) => {
      const presentation =
        error instanceof ApiError
          ? { kind: error.kind, title: error.title, message: error.message }
          : describeFailure({ code: 'NETWORK_ERROR' })

      if (presentation.kind === 'premium') {
        showPremium()
        return
      }
      if (presentation.kind === 'auth-required' || presentation.kind === 'session-expired') {
        showSessionExpired()
        return
      }
      if (presentation.kind === 'not-found') {
        setDialog({
          kind: 'message',
          title: options.title ?? presentation.title,
          description: options.description ?? presentation.message,
          showHome: true,
        })
        return
      }
      if (presentation.kind === 'unavailable' || presentation.kind === 'network') {
        setDialog({
          kind: 'message',
          title: options.title ?? presentation.title,
          description: options.description ?? presentation.message,
          retry: options.retry,
        })
        return
      }
      setDialog({
        kind: 'message',
        title: options.title ?? presentation.title,
        description: options.description ?? presentation.message,
      })
    },
    [showPremium, showSessionExpired],
  )

  useEffect(() => {
    const onPremium = () => showPremium()
    const onSession = () => showSessionExpired()
    window.addEventListener('kiut:premium-required', onPremium)
    window.addEventListener('kiut:session-expired', onSession)
    return () => {
      window.removeEventListener('kiut:premium-required', onPremium)
      window.removeEventListener('kiut:session-expired', onSession)
    }
  }, [showPremium, showSessionExpired])

  const goHome = useCallback(() => {
    close()
    navigate(homeForRole(user?.role ?? 'member'))
  }, [close, navigate, user?.role])

  const goToLogin = useCallback(() => {
    // The route guard may already have moved to /auth/login and put the return
    // destination in `next`. Closing the dialog must not discard that query.
    if (location.pathname === '/auth/login') {
      close()
      return
    }
    const current = `${location.pathname}${location.search}`
    const next = current.startsWith('/auth') ? '' : `?next=${encodeURIComponent(current)}`
    close()
    navigate(`/auth/login${next}`)
  }, [close, location.pathname, location.search, navigate])

  const goToPremium = useCallback(() => {
    close()
    navigate('/member/membership')
  }, [close, navigate])

  const value = useMemo(
    () => ({ showError, showPremium, showRoleDenied, showSessionExpired }),
    [showError, showPremium, showRoleDenied, showSessionExpired],
  )

  return (
    <AppErrorContext.Provider value={value}>
      {children}
      <Dialog open={dialog !== null} onOpenChange={(open) => (!open ? close() : undefined)}>
        {dialog ? (
          <DialogContent
            title={
              dialog.kind === 'premium'
                ? 'Unlock this with Digital Club Premium'
                : dialog.kind === 'role'
                  ? dialog.scope === 'admin'
                    ? 'This area is for administrators'
                    : 'You do not have access to this area'
                  : dialog.kind === 'session'
                    ? 'Your session has expired'
                    : dialog.title
            }
            description={
              dialog.kind === 'premium'
                ? 'Get access to exclusive learning resources, advanced training and more opportunities to build your skills.'
                : dialog.kind === 'role'
                  ? dialog.scope === 'admin'
                    ? 'You need an administrator account to access this section.'
                    : 'This section is available to a different account role.'
                  : dialog.kind === 'session'
                    ? 'Please sign in again to continue.'
                    : dialog.description
            }
            size={dialog.kind === 'premium' ? 'md' : 'sm'}
            footer={
              dialog.kind === 'premium' ? (
                <>
                  <Button variant="outline" size="sm" onClick={close}>
                    Maybe Later
                  </Button>
                  <Button size="sm" onClick={goToPremium}>
                    View Premium Benefits
                  </Button>
                </>
              ) : dialog.kind === 'role' ? (
                <>
                  <Button variant="outline" size="sm" onClick={close}>
                    Close
                  </Button>
                  <Button size="sm" onClick={goHome}>
                    {user?.role === 'admin' ? 'Switch to Admin Dashboard' : 'Return to Dashboard'}
                  </Button>
                </>
              ) : dialog.kind === 'session' ? (
                <Button size="sm" onClick={goToLogin}>
                  Sign In
                </Button>
              ) : (
                <>
                  <Button variant="outline" size="sm" onClick={close}>
                    Close
                  </Button>
                  {dialog.retry ? (
                    <Button
                      size="sm"
                      iconLeft={<RefreshCw className="h-3.5 w-3.5" />}
                      onClick={() => {
                        close()
                        dialog.retry?.()
                      }}
                    >
                      Try Again
                    </Button>
                  ) : dialog.showHome ? (
                    <Button size="sm" onClick={goHome}>
                      Return to Dashboard
                    </Button>
                  ) : null}
                </>
              )
            }
          >
            {dialog.kind === 'premium' ? (
              <div className="space-y-5">
                <div className="rounded-lg border border-brand-200 bg-brand-50/70 p-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-brand-700 ring-1 ring-brand-100">
                      <Crown className="h-5 w-5" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[0.875rem] font-semibold text-ink-950">Digital Club Premium</p>
                      <p className="mt-0.5 text-[0.75rem] leading-5 text-ink-600">
                        Everything in the Free plan, plus the tools and opportunities that help you go further.
                      </p>
                    </div>
                  </div>
                  <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                    {PREMIUM_BENEFITS.map(({ label, Icon }) => (
                      <li key={label} className="flex items-start gap-2 text-[0.8125rem] leading-5 text-ink-700">
                        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" aria-hidden />
                        {label}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-line px-4 py-3">
                  <span className="text-[0.75rem] font-medium uppercase tracking-[0.08em] text-ink-400">
                    Premium membership
                  </span>
                  <span className="text-[1.25rem] font-semibold tracking-tight text-ink-950">
                    TSh 10,000 <span className="text-[0.75rem] font-normal text-ink-500">/ semester</span>
                  </span>
                </div>

                <p className="flex items-start gap-2 text-[0.6875rem] leading-5 text-ink-500">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-700" aria-hidden />
                  Premium activates after the club verifies your payment. Your existing Free membership stays available.
                </p>
              </div>
            ) : dialog.kind === 'role' ? (
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                  <ShieldCheck className="h-4 w-4" aria-hidden />
                </span>
                <p className="text-[0.8125rem] leading-6 text-ink-600">
                  {dialog.scope === 'admin'
                    ? 'Your current account does not have administrator access. Return to your dashboard to keep using the club features available to you.'
                    : 'Return to your dashboard to continue with the features available to your account.'}
                </p>
              </div>
            ) : dialog.kind === 'session' ? (
              <p className="text-[0.8125rem] leading-6 text-ink-600">
                For your security, your session ended. Sign in again and we will bring you back to this page.
              </p>
            ) : (
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink-50 text-ink-500">
                  <ShieldCheck className="h-4 w-4" aria-hidden />
                </span>
                <p className="text-[0.8125rem] leading-6 text-ink-600">{dialog.description}</p>
              </div>
            )}
          </DialogContent>
        ) : null}
      </Dialog>
    </AppErrorContext.Provider>
  )
}

export function useAppError() {
  const context = useContext(AppErrorContext)
  if (!context) throw new Error('useAppError must be used inside AppErrorProvider')
  return context
}
