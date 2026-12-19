import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import * as Dialog from '@radix-ui/react-dialog'
import {
  ArrowLeft,
  Bell,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  UserRound,
  X,
} from '../ui/icons'
import type { LucideIcon } from '../ui/icons'
import { cn } from '../../lib/utils'
import { useAuth } from '../../context/AuthContext'
import { Avatar } from '../ui/misc'
import { Dropdown, DropdownContent, DropdownItem, DropdownSeparator, DropdownTrigger } from '../ui/dropdown'
import { useToast } from '../../context/ToastContext'
import { GlobalSearch } from './GlobalSearch'
import { usePreferences } from '../../features/settings/preferences'
import { Select, Switch } from '../ui/field'
import { lmsActions, resetDemoState, useLms } from '../../features/lms/store'
import { useScrollReveal } from '../../lib/scrollReveal'
import { FrameGrid, NodeArc, SignalField, StageTrack } from '../site/ornaments'

export type NavItem = {
  label: string
  to: string
  icon: LucideIcon
  badge?: number | string
  end?: boolean
  /** Routes that belong to this destination, so consolidated hubs stay highlighted. */
  match?: string[]
}

export type NavSection = { label: string; items: NavItem[] }

/** Tracks a media query so the rail can switch to its compact state on tablets. */
function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() =>
    typeof window === 'undefined' ? true : window.matchMedia(query).matches,
  )
  useEffect(() => {
    const mql = window.matchMedia(query)
    const onChange = () => setMatches(mql.matches)
    onChange()
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [query])
  return matches
}

/**
 * Browser history, not a private stack.
 *
 * React Router stores its position in `history.state.idx`; moving with
 * ``navigate(-1)``/``navigate(1)`` therefore stays in step with the browser's
 * own back/forward buttons. A push or replace truncates the forward entries, so
 * the furthest index seen is lowered whenever one happens. The homepage is used
 * only when there genuinely is no earlier entry in this tab.
 */
function useBrowserHistory(homeTo: string) {
  const navigate = useNavigate()
  const location = useLocation()
  const navigationType = useNavigationType()
  const currentIndex = Number(window.history.state?.idx ?? 0)
  const furthest = useRef(currentIndex)
  const [canForward, setCanForward] = useState(false)

  useEffect(() => {
    const index = Number(window.history.state?.idx ?? 0)
    if (navigationType === 'PUSH' || navigationType === 'REPLACE') {
      furthest.current = index
    } else if (index > furthest.current) {
      furthest.current = index
    }
    setCanForward(index < furthest.current)
  }, [location.key, navigationType])

  return {
    canBack: currentIndex > 0,
    canForward: canForward && currentIndex < furthest.current,
    back: () => (currentIndex > 0 ? navigate(-1) : navigate(homeTo)),
    forward: () => (currentIndex < furthest.current ? navigate(1) : undefined),
  }
}

function NavItemLink({
  item,
  active,
  collapsed,
  compact,
  onNavigate,
}: {
  item: NavItem
  active: boolean
  collapsed?: boolean
  compact?: boolean
  onNavigate?: () => void
}) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      aria-label={collapsed ? item.label : undefined}
      className={cn(
        'group relative flex items-center rounded-[11px] font-medium transition-colors duration-200',
        compact ? 'h-11 gap-3 px-3 text-[0.875rem]' : 'h-11 gap-3 px-3 text-[0.8125rem]',
        collapsed ? 'mx-auto h-12 w-12 justify-center px-0' : 'w-full',
        active ? 'bg-nav-active text-nav-active-text' : 'text-ink-600 hover:bg-nav-hover hover:text-ink-950',
      )}
    >
      {/* The glyph sits directly on the navigation surface: no tile, chip or
          square container of its own. */}
      <Icon
        className={cn('shrink-0', active ? 'opacity-100' : 'opacity-85 group-hover:opacity-100')}
        size={22}
        aria-hidden
      />
      {!collapsed ? <span className="min-w-0 flex-1 truncate">{item.label}</span> : null}
      {!collapsed && item.badge ? (
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-100 px-1.5 text-[0.6875rem] font-semibold tabular text-brand-900">
          {item.badge}
        </span>
      ) : null}
    </NavLink>
  )
}

function NavRail({
  nav,
  collapsed,
  activeItem,
  compact,
  onNavigate,
  className,
}: {
  nav: NavSection[]
  collapsed?: boolean
  activeItem: (item: NavItem) => boolean
  compact?: boolean
  onNavigate?: () => void
  className?: string
}) {
  return (
    <nav
      aria-label="Dashboard navigation"
      className={cn(
        'rail-block flex min-h-0 flex-col gap-0.5 overflow-y-auto scrollbar-thin',
        collapsed ? 'rounded-2xl p-1.5' : 'rounded-2xl p-2',
        className,
      )}
    >
      {nav.map((section, sectionIndex) => (
        <div key={section.label || 'primary'} className="flex flex-col gap-0.5">
          {section.label && !collapsed ? (
            <p
              className={cn(
                'px-3 pb-1 text-[0.625rem] font-semibold text-ink-400',
                sectionIndex === 0 ? 'pt-1' : 'pt-3',
              )}
            >
              {section.label}
            </p>
          ) : null}
          {sectionIndex > 0 && collapsed ? <span aria-hidden className="mx-2.5 my-1.5 h-px bg-line" /> : null}
          {section.items.map((item) => (
            <NavItemLink
              key={item.to}
              item={item}
              active={activeItem(item)}
              collapsed={collapsed}
              compact={compact}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      ))}
    </nav>
  )
}

/**
 * The compact panel opened from the sidebar Settings icon. It changes the real
 * theme (the same preference store the full Settings page uses) and links to
 * the complete page only through its final Settings destination.
 */
function QuickSettingsPanel({
  settingsTarget,
  onNavigate,
  preview,
}: {
  settingsTarget: string
  onNavigate: () => void
  preview?: { role: 'member' | 'admin'; name: string; email: string }
}) {
  const { preferences, setTheme, update } = usePreferences()
  const lms = useLms()
  const { push } = useToast()
  const isOcean = preferences.theme === 'ocean'

  return (
    <div
      role="dialog"
      aria-label="Quick settings"
      data-quick-settings
      className="rounded-xl border border-line bg-surface p-3 shadow-float"
    >
      <p className="px-1 text-[0.8125rem] font-semibold text-ink-950">Quick settings</p>

      <div className="mt-2.5 rounded-lg border border-line p-2">
        <p className="px-1 pb-1.5 text-[0.625rem] font-semibold text-ink-400">Appearance</p>
        <div role="group" aria-label="Palette" className="grid grid-cols-2 gap-1">
          {(['light', 'dark'] as const).map((mode) => {
            const active = isOcean === (mode === 'dark')
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={active}
                onClick={() => setTheme(mode === 'dark' ? 'ocean' : 'fresh')}
                className={cn(
                  'inline-flex h-9 items-center justify-center gap-1.5 rounded-md border text-[0.75rem] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700',
                  active
                    ? 'border-brand-300 bg-brand-50 text-brand-900'
                    : 'border-transparent text-ink-600 hover:bg-nav-hover hover:text-ink-950',
                )}
              >
                <span
                  aria-hidden
                  className={cn('h-1.5 w-1.5 rounded-full', active ? 'bg-brand-600' : 'bg-ink-300')}
                />
                {mode === 'dark' ? 'Blue field' : 'Green field'}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-2 rounded-lg border border-line p-2.5">
        <Switch
          checked={preferences.motion === 'reduced'}
          onCheckedChange={(checked) => update({ motion: checked ? 'reduced' : 'system' })}
          label="Reduce motion"
        />
        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-line pt-2.5">
          <span className="flex items-center gap-1.5 text-[0.75rem] font-medium text-ink-800">
            <Bell className="h-3.5 w-3.5 text-ink-400" aria-hidden />
            Notifications
          </span>
          <Link
            to={`${settingsTarget}?section=notifications`}
            onClick={onNavigate}
            className="text-[0.6875rem] font-semibold text-brand-800 hover:underline"
          >
            Review
          </Link>
        </div>
      </div>

      {/* The demonstration controls live here now that the top bar carries no
          demo affordance. They are a label and a local store, never a session. */}
      <div className="mt-2 rounded-lg border border-line p-2">
        <p className="px-1 pb-1 text-[0.625rem] font-semibold text-ink-400">Demo data</p>
        <div className="grid gap-0.5">
          <Link
            to="/preview/member"
            onClick={onNavigate}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[0.75rem] font-medium text-ink-700 transition-colors hover:bg-nav-hover hover:text-ink-950"
          >
            <LayoutDashboard size={14} aria-hidden />
            Member preview
          </Link>
          <Link
            to="/preview/admin"
            onClick={onNavigate}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[0.75rem] font-medium text-ink-700 transition-colors hover:bg-nav-hover hover:text-ink-950"
          >
            <ShieldCheck size={14} aria-hidden />
            Admin preview
          </Link>
        </div>
        <label className="mt-0.5 block px-2 text-[0.6875rem] font-medium text-ink-600">
          Learning Hub learner
          <Select
            value={lms.activeLearnerId}
            onChange={(event) => lmsActions.setActiveLearner(event.target.value)}
            aria-label="Learning Hub demo learner"
            className="mt-1 h-8 text-[0.75rem]"
          >
            {lms.members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name} — {member.plan}
              </option>
            ))}
          </Select>
        </label>
        <button
          type="button"
          onClick={() => {
            resetDemoState()
            onNavigate()
            push({ tone: 'success', title: 'Learning Hub demo data reset' })
          }}
          className="mt-1 flex w-full items-center rounded-md px-2 py-1.5 text-left text-[0.75rem] font-medium text-ink-700 transition-colors hover:bg-nav-hover hover:text-ink-950"
        >
          Reset learning demo data
        </button>
        <button
          type="button"
          onClick={() => {
            resetDemoState()
            window.location.reload()
          }}
          className="flex w-full items-center rounded-md px-2 py-1.5 text-left text-[0.75rem] font-medium text-ink-700 transition-colors hover:bg-nav-hover hover:text-ink-950"
        >
          Reset demo state
        </button>
        {preview ? (
          <Link
            to="/"
            onClick={onNavigate}
            className="flex items-center rounded-md px-2 py-1.5 text-[0.75rem] font-medium text-ink-500 transition-colors hover:bg-nav-hover hover:text-ink-950"
          >
            Exit preview
          </Link>
        ) : null}
      </div>

      <Link
        to={settingsTarget}
        data-quick-settings
        onClick={onNavigate}
        className="mt-2 flex items-center gap-2.5 rounded-lg border border-line px-2.5 py-2.5 transition-colors hover:border-ink-300 hover:bg-nav-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-ink-50 text-ink-600">
          <Settings className="h-4 w-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[0.8125rem] font-semibold text-ink-900">Settings</span>
          <span className="block truncate text-[0.6875rem] text-ink-500">Manage your account and preferences.</span>
        </span>
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-400" aria-hidden />
      </Link>
    </div>
  )
}

function DashboardMotif({ pathname }: { pathname: string }) {
  if (pathname.startsWith('/admin/finance') || pathname.startsWith('/admin/payments')) {
    return <NodeArc className="pointer-events-none absolute -z-10 right-0 top-0 hidden h-[170px] w-[520px] opacity-60 xl:block" tone="blue" speed={26} />
  }
  if (
    pathname.includes('/learning') ||
    pathname.startsWith('/member/quizzes') ||
    pathname.startsWith('/member/warmups') ||
    pathname.startsWith('/admin/learning')
  ) {
    return <StageTrack className="pointer-events-none absolute -z-10 right-0 top-0 hidden h-[140px] w-[620px] opacity-60 xl:block" speed={23} />
  }
  if (pathname.startsWith('/admin/gallery') || pathname.startsWith('/member/projects')) {
    return <FrameGrid className="pointer-events-none absolute -z-10 right-0 top-0 hidden h-[220px] w-[220px] opacity-60 xl:block" tone="blue" speed={30} />
  }
  return <SignalField className="pointer-events-none absolute -z-10 right-0 top-0 hidden h-[150px] w-[600px] opacity-60 xl:block" tone={pathname.startsWith('/admin') ? 'green' : 'blue'} speed={20} />
}

export function AppShell({
  nav,
  areaLabel,
  areaTone = 'member',
  homeTo,
  profileTo,
  notificationsTo,
  settingsTo,
  unread = 0,
  preview,
}: {
  nav: NavSection[]
  areaLabel: string
  areaTone?: 'member' | 'admin'
  homeTo: string
  profileTo: string
  notificationsTo: string
  settingsTo?: string
  unread?: number
  /** Present only on the public demo routes. It is a label, never a session. */
  preview?: { role: 'member' | 'admin'; name: string; email: string }
}) {
  const { user, logout, ensureMemberView } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const { push } = useToast()
  /* Dashboard content reveals use the same system as the public pages. */
  useScrollReveal()
  /* Re-apply the stored theme on entry, so a visit to the public site cannot
     leave the dashboard on the public palette switch. */
  usePreferences()
  const totalUnread = unread
  const [mobileOpen, setMobileOpen] = useState(false)
  /* Below 1024px the sidebar is replaced by the labelled drawer, so tablets
     never get an icon-only rail with no way to read the destinations. */
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const isSidebarVisible = useMediaQuery('(min-width: 1024px)')
  const [quickOpen, setQuickOpen] = useState(false)
  const [switching, setSwitching] = useState(false)
  const quickPanelRef = useRef<HTMLDivElement | null>(null)
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(`kiut-nav-${areaTone}`) === 'collapsed'
    } catch {
      return false
    }
  })

  const railCollapsed = collapsed || !isDesktop

  const settingsTarget = settingsTo ?? (areaTone === 'admin' ? '/admin/settings' : '/member/settings')
  const history = useBrowserHistory(homeTo)

  useEffect(() => {
    setMobileOpen(false)
    setQuickOpen(false)
  }, [location.pathname])

  /* Outside click and Escape close the panel; focus moves into it when it opens
     so the controls are reachable from the keyboard. */
  useEffect(() => {
    if (!quickOpen) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null
      if (target?.closest('[data-quick-settings], [data-quick-settings-trigger]')) return
      setQuickOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setQuickOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    const focusTimer = window.setTimeout(() => {
      quickPanelRef.current?.querySelector<HTMLElement>('button, a')?.focus()
    }, 0)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      window.clearTimeout(focusTimer)
    }
  }, [quickOpen])

  useEffect(() => {
    try {
      localStorage.setItem(`kiut-nav-${areaTone}`, collapsed ? 'collapsed' : 'expanded')
    } catch {
      /* ignore */
    }
  }, [collapsed, areaTone])

  const isItemActive = (item: NavItem) => {
    if (item.end) return location.pathname === item.to
    return (item.match ?? [item.to]).some(
      (path) => location.pathname === path || location.pathname.startsWith(`${path}/`),
    )
  }

  const settingsActive = location.pathname === settingsTarget || location.pathname.startsWith(`${settingsTarget}/`)
  const canSwitchDashboards =
    user?.role === 'admin' && (areaTone === 'admin' || areaTone === 'member')

  /**
   * Dashboard switching is navigation, not impersonation: the administrator's
   * session and role stay exactly the same. Only the member view needs a small
   * preparation call so an admin without a profile has one to render.
   */
  async function switchDashboard() {
    if (switching || !user || user.role !== 'admin') return
    setSwitching(true)
    try {
      if (areaTone === 'admin') {
        await ensureMemberView()
        navigate('/member')
      } else if (areaTone === 'member') {
        navigate('/admin')
      }
    } catch {
      push({
        tone: 'error',
        title: 'Could not switch dashboard',
        description: 'Your session is unchanged. Please try again.',
      })
    } finally {
      setSwitching(false)
    }
  }

  const title = useMemo(() => {
    if (settingsActive) return 'Settings'
    if (areaTone === 'member' && location.pathname.startsWith('/member/members/')) return 'Member profile'
    const ranked = nav
      .flatMap((section) => section.items)
      .map((item) => {
        const prefixes = item.match ?? [item.to]
        const matched = prefixes
          .filter((path) => (item.end ? location.pathname === path : location.pathname === path || location.pathname.startsWith(`${path}/`)))
          .sort((a, b) => b.length - a.length)[0]
        return { item, matched }
      })
      .filter((entry) => entry.matched)
      .sort((a, b) => (b.matched?.length ?? 0) - (a.matched?.length ?? 0))
    return ranked[0]?.item.label ?? areaLabel
  }, [location.pathname, nav, areaLabel, areaTone, settingsActive, settingsTarget])

  return (
    <div className="min-h-screen bg-canvas">
      {/* Sidebar: branding block, one centred navigation block, settings block. */}
      <aside
        className={cn(
          'fixed bottom-3 left-3 top-3 z-30 hidden flex-col gap-3 transition-[width] duration-300 ease-smooth lg:flex',
          railCollapsed ? 'w-[64px]' : 'w-[232px]',
        )}
        aria-label={`${areaLabel} navigation`}
      >
        {/* Branding and collapse control share one block in both states. */}
        {railCollapsed ? (
          <div className="rail-block mx-auto flex h-16 w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-full p-1">
            <Link
              to="/"
              className="flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-nav-hover"
              aria-label="KIUT Digital Club public website"
              title="KIUT Digital Club"
            >
              <img src="/brand/kiut-giraffe-mark.png" alt="KIUT Digital Club" width={512} height={512} className="h-7 w-7 object-contain" />
            </Link>
            {isDesktop ? (
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-ink-500 transition-colors hover:bg-nav-hover hover:text-ink-950"
                aria-label="Open sidebar"
                title="Open sidebar"
              >
                <PanelLeftOpen size={16} aria-hidden />
              </button>
            ) : null}
          </div>
        ) : (
          <div className="rail-block flex shrink-0 items-center gap-1 rounded-2xl p-2">
            <Link
              to="/"
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-0.5 py-1"
              aria-label="KIUT Digital Club public website"
              title="Open the public website"
            >
              <img
                src="/brand/kiut-digital-club-logo.png"
                alt=""
                className="h-9 w-9 shrink-0 object-contain"
              />
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-[0.8125rem] font-semibold text-ink-950">KIUT Digital Club</span>
                <span className="block truncate text-[0.6875rem] text-ink-500">{areaLabel}</span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-500 transition-colors hover:bg-nav-hover hover:text-ink-950"
              aria-label="Close sidebar"
              title="Close sidebar"
            >
              <PanelLeftClose size={19} aria-hidden />
            </button>
          </div>
        )}

        {/* One shared navigation block, centred vertically in the rail. The
            column has a definite height, so the rail is capped to it and
            scrolls internally once the destinations no longer fit. */}
        <div className="flex min-h-0 flex-1 items-center">
          <div className="flex h-full min-h-0 w-full flex-col justify-center">
            <NavRail nav={nav} collapsed={railCollapsed} activeItem={isItemActive} className="max-h-full" />
          </div>
        </div>

        {/* Settings, anchored at the bottom in its own block. It opens quick
            settings; the full page is reached from inside the panel. */}
        <div className={cn('rail-block relative shrink-0', railCollapsed ? 'rounded-full p-1.5' : 'rounded-2xl p-2')}>
          <button
            type="button"
            data-quick-settings-trigger
            onClick={() => setQuickOpen((open) => !open)}
            title={railCollapsed ? 'Settings' : undefined}
            aria-label={railCollapsed ? 'Settings' : undefined}
            aria-haspopup="dialog"
            aria-expanded={quickOpen}
            aria-controls="quick-settings-panel"
            className={cn(
              'flex items-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700',
              railCollapsed
                ? 'mx-auto h-12 w-12 justify-center rounded-full'
                : 'h-11 w-full gap-3 rounded-[11px] px-3 text-[0.8125rem]',
              settingsActive || quickOpen
                ? 'bg-nav-active text-nav-active-text'
                : 'text-ink-600 hover:bg-nav-hover hover:text-ink-950',
            )}
          >
            <Settings size={22} className="shrink-0" aria-hidden />
            {!railCollapsed ? <span className="flex-1 text-left">Settings</span> : null}
          </button>
          {quickOpen && isSidebarVisible ? (
            <div
              id="quick-settings-panel"
              ref={quickPanelRef}
              className="absolute bottom-0 left-full z-50 ml-3 w-[300px] max-w-[calc(100vw-2rem)]"
            >
              <QuickSettingsPanel settingsTarget={settingsTarget} onNavigate={() => setQuickOpen(false)} preview={preview} />
            </div>
          ) : null}
        </div>
      </aside>

      <div
        className={cn(
          'min-h-screen transition-[padding] duration-300 ease-smooth',
          railCollapsed ? 'lg:pl-[88px]' : 'lg:pl-[256px]',
        )}
      >
        {/* Topbar: four independent floating surfaces. */}
        <div className="sticky top-3 z-20 px-3 sm:px-4 lg:px-5">
          <header className="flex items-center gap-2 sm:gap-2.5">
            <div className="rail-block flex h-12 min-w-0 flex-1 items-center gap-1 rounded-2xl px-1.5 sm:h-14 sm:gap-1.5 sm:px-2.5">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
                className="anim-menu inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-600 transition-colors hover:bg-nav-hover hover:text-ink-950 lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden />
              </button>

              <div className="hidden shrink-0 items-center gap-0.5 sm:flex">
                <button
                  type="button"
                  onClick={history.back}
                  disabled={!history.canBack}
                  aria-label="Back"
                  title="Back"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-500 transition-colors hover:bg-nav-hover hover:text-ink-950 disabled:pointer-events-none disabled:text-ink-300"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={history.forward}
                  disabled={!history.canForward}
                  aria-label="Forward"
                  title="Forward"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-500 transition-colors hover:bg-nav-hover hover:text-ink-950 disabled:pointer-events-none disabled:text-ink-300"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden />
                </button>
              </div>

              <div aria-hidden className="mx-0.5 hidden h-5 w-px shrink-0 bg-line sm:block" />

              <p className="min-w-0 flex-1 truncate px-1 text-[0.8125rem] font-semibold text-ink-900">{title}</p>
            </div>

            <div className="h-12 shrink-0 sm:h-14">
              <GlobalSearch nav={nav} areaLabel={areaLabel} areaTone={areaTone} settingsTo={settingsTarget} />
            </div>

            <Link
              to={notificationsTo}
              aria-label={`Notifications${totalUnread ? `, ${totalUnread} unread` : ''}`}
              className="rail-block group relative inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-ink-600 transition-colors hover:border-ink-300 hover:text-ink-950 sm:h-14 sm:w-14"
            >
              <Bell className="anim-bell h-5 w-5" aria-hidden />
              {totalUnread > 0 ? (
                <span className="absolute right-2 top-2 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[0.5625rem] font-semibold tabular text-white ring-2 ring-surface sm:right-2.5 sm:top-2.5">
                  {totalUnread > 9 ? '9+' : totalUnread}
                </span>
              ) : null}
            </Link>

            <Dropdown>
              <DropdownTrigger asChild>
                <button
                  type="button"
                  className="rail-block flex h-12 w-12 shrink-0 items-center justify-center rounded-full p-1 transition-shadow hover:ring-2 hover:ring-brand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 sm:h-14 sm:w-14 sm:p-1.5"
                  aria-label="Account menu"
                >
                  <Avatar name={preview?.name ?? user?.name ?? 'Member'} avatar={user?.avatar} size="sm" />
                </button>
              </DropdownTrigger>
              <DropdownContent>
                <div className="px-2.5 py-2">
                  <p className="text-[0.8125rem] font-semibold text-ink-900">{preview?.name ?? user?.name}</p>
                  <p className="truncate text-[0.6875rem] text-ink-500">{preview?.email ?? user?.email}</p>
                  <p className="mt-1 text-[0.625rem] font-semibold text-ink-400">
                    {areaLabel}
                  </p>
                </div>
                <DropdownSeparator />
                <DropdownItem to={profileTo} icon={<UserRound size={15} />}>
                  Profile
                </DropdownItem>
                <DropdownItem icon={<Settings size={15} />} onSelect={() => setQuickOpen(true)}>
                  Settings
                </DropdownItem>
                {canSwitchDashboards ? (
                  <>
                    <DropdownSeparator />
                    <DropdownItem
                      icon={areaTone === 'admin' ? <LayoutDashboard size={15} /> : <ShieldCheck size={15} />}
                      onSelect={() => {
                        void switchDashboard()
                      }}
                    >
                      {switching
                        ? 'Preparing dashboard…'
                        : areaTone === 'admin'
                          ? 'Switch to Member Dashboard'
                          : 'Switch to Admin Dashboard'}
                    </DropdownItem>
                  </>
                ) : null}
                <DropdownSeparator />
                <DropdownItem to="/" icon={<ArrowLeft size={15} />}>
                  Back to website
                </DropdownItem>
                {preview ? null : (
                  <DropdownItem
                    destructive
                    icon={<LogOut size={15} />}
                    onSelect={() => {
                      logout()
                      push({ tone: 'info', title: 'Signed out' })
                      navigate('/')
                    }}
                  >
                    Sign out
                  </DropdownItem>
                )}
              </DropdownContent>
            </Dropdown>
          </header>
        </div>

        {/* Extra bottom padding on phones keeps the floating chat launcher from
            sitting on top of the last controls of the page. */}
        <main id="main" className="relative isolate mx-auto w-full max-w-[1320px] px-4 pb-24 pt-6 sm:px-6 sm:pb-10 lg:px-5 lg:pb-7 lg:pt-7">
          <DashboardMotif pathname={location.pathname} />
          <Outlet />
        </main>
      </div>

      {/* Mobile: the same three areas inside an intentional drawer. */}
      <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[65] bg-ink-950/50 data-[state=open]:animate-fade-in lg:hidden" />
          <Dialog.Content className="fixed bottom-3 left-3 top-3 z-[70] flex w-[82%] max-w-[300px] flex-col gap-3 rounded-2xl bg-canvas p-2 text-ink-700 shadow-float focus:outline-none data-[state=open]:animate-slide-in lg:hidden">
            <div className="rail-block flex items-center justify-between gap-2 rounded-2xl p-2">
              <Link to="/" onClick={() => setMobileOpen(false)} className="flex min-w-0 items-center gap-2.5 p-1">
                <img src="/brand/kiut-digital-club-logo.png" alt="" className="h-9 w-auto shrink-0 object-contain" />
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-[0.8125rem] font-semibold text-ink-950">KIUT Digital Club</span>
                  <span className="block truncate text-[0.6875rem] text-ink-500">{areaLabel}</span>
                </span>
              </Link>
              <Dialog.Close
                aria-label="Close navigation"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-500 hover:bg-nav-hover"
              >
                <X className="h-4 w-4" aria-hidden />
              </Dialog.Close>
            </div>
            <Dialog.Title className="sr-only">{areaLabel} navigation</Dialog.Title>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <NavRail nav={nav} activeItem={isItemActive} compact onNavigate={() => setMobileOpen(false)} />
            </div>
            <div className="rail-block shrink-0 rounded-2xl p-2">
              <button
                type="button"
                data-quick-settings-trigger
                aria-haspopup="dialog"
                aria-expanded={quickOpen}
                aria-controls="quick-settings-panel"
                onClick={() => {
                  setMobileOpen(false)
                  setQuickOpen(true)
                }}
                className={cn(
                  'flex h-11 w-full items-center gap-3 rounded-[11px] px-3 text-left text-[0.875rem] font-medium',
                  settingsActive ? 'bg-nav-active text-nav-active-text' : 'text-ink-600 hover:bg-nav-hover hover:text-ink-950',
                )}
              >
                <Settings size={22} className="shrink-0" aria-hidden />
                Settings
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Phones and the collapsed tablet rail: the quick panel becomes a
          bottom sheet so it never covers the navigation trigger itself. */}
      {quickOpen && !isSidebarVisible ? (
        <>
          <div aria-hidden className="fixed inset-0 z-[75] bg-ink-950/30 lg:hidden" />
          <div
            id="quick-settings-panel"
            ref={quickPanelRef}
            className="fixed inset-x-3 bottom-3 z-[80] max-h-[calc(100dvh-1.5rem)] overflow-y-auto scrollbar-thin lg:hidden"
          >
            <QuickSettingsPanel settingsTarget={settingsTarget} onNavigate={() => setQuickOpen(false)} preview={preview} />
          </div>
        </>
      ) : null}
    </div>
  )
}
