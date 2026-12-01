import { useEffect } from 'react'
import { AppShell, type NavSection } from './AppShell'
import { useToast } from '../../context/ToastContext'
import { markPreviewSession, type PreviewRole } from '../../lib/previewData'

/**
 * The public demo frame.
 *
 * It is the real dashboard shell — same sidebar, topbar, navigation and pages —
 * wrapped with a demo strip and a demo identity. It is not a session: there is
 * no login, no token and no role, and the pages inside read only the sample
 * records in `previewData`.
 */
export function PreviewShell({
  role,
  nav,
  areaLabel,
  homeTo,
  profileTo,
  notificationsTo,
  settingsTo,
  unread,
  identity,
}: {
  role: PreviewRole
  nav: NavSection[]
  areaLabel: string
  homeTo: string
  profileTo: string
  notificationsTo: string
  settingsTo?: string
  unread?: number
  identity: { name: string; email: string }
}) {
  const { push } = useToast()

  /* Remember this visit for the tab so a stale `/member/…` link returns to the
     preview rather than a sign-in page. It authorises nothing. */
  markPreviewSession(role)

  useEffect(() => {
    const onBlocked = (event: Event) => {
      const message = (event as CustomEvent<string>).detail
      push({
        tone: 'info',
        title: 'Not available in the demo preview',
        description: message,
      })
    }
    window.addEventListener('kiut:demo-blocked', onBlocked)
    return () => window.removeEventListener('kiut:demo-blocked', onBlocked)
  }, [push])

  return (
    <AppShell
      nav={nav}
      areaLabel={areaLabel}
      areaTone={role}
      homeTo={homeTo}
      profileTo={profileTo}
      notificationsTo={notificationsTo}
      settingsTo={settingsTo}
      unread={unread}
      preview={{ role, name: identity.name, email: identity.email }}
    />
  )
}

export default PreviewShell
