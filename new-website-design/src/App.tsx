import { useEffect, useMemo, useRef, useState } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { AuthProvider, homeForRole, useAuth } from './context/AuthContext'
import { AppErrorProvider, useAppError } from './context/AppErrorContext'
import { usePublicTheme } from './features/settings/preferences'
import { ToastProvider } from './context/ToastContext'
import { TooltipProvider } from './components/ui/tooltip'
import { SiteHeader } from './components/site/SiteHeader'
import { SiteFooter } from './components/site/SiteFooter'
import { AppShell, type NavSection } from './components/app/AppShell'
import { PreviewShell } from './components/app/PreviewShell'
import { BootLoadingScreen } from './components/app/LoadingStates'
import {
  ADMIN_PREVIEW_IDENTITY,
  dashboardRoleFor,
  MEMBER_PREVIEW_IDENTITY,
  PREVIEW_PREFIX,
  previewRoleFor,
  previewSessionRole,
  previewTwin,
  type PreviewRole,
} from './lib/previewData'
import { memberApi } from './lib/memberApi'
import {
  Activity,
  Award,
  BadgeCheck,
  BarChart3,
  BookOpenCheck,
  CalendarDays,
  ClipboardList,
  Crown,
  FileBarChart2,
  FileText,
  FolderGit2,
  Gauge,
  GraduationCap,
  Handshake,
  House,
  IdCard,
  Images,
  Layers,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Newspaper,
  QrCode,
  ScanLine,
  Settings,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  Trophy,
  UserRound,
  Users,
  Vote,
  Wallet,
} from './components/ui/icons'
import { Home } from './pages/public/Home'
import { About } from './pages/public/About'
import { Projects } from './pages/public/Projects'
import { Topics } from './pages/public/Topics'
import { Learn } from './pages/public/Learn'
import { Leaders } from './pages/public/Leaders'
import { Events } from './pages/public/Events'
import { EventDetail } from './pages/public/EventDetail'
import { EventRsvp } from './pages/public/EventRsvp'
import { News, NewsDetail } from './pages/public/News'
import { Blogs, BlogPost } from './pages/public/Blogs'
import { Gallery } from './pages/public/Gallery'
import { Contact } from './pages/public/Contact'
import { Members, Students, Alumni } from './pages/public/Members'
import { MemberProfilePage } from './pages/public/MemberProfile'
import { Elections, ElectionDetail } from './pages/public/Elections'
import { VerifyId } from './pages/public/VerifyId'
import { AuthLayout } from './pages/auth/AuthLayout'
import { Login } from './pages/auth/Login'
import { Register } from './pages/auth/Register'
import { ForgotPassword } from './pages/auth/ForgotPassword'
import { ResetPassword } from './pages/auth/ResetPassword'
import { NotFound } from './pages/public/NotFound'
import { MemberDashboard } from './pages/member/Dashboard'
import { LearningHome } from './pages/lms/LearningHome'
import { CourseCatalogue } from './pages/lms/CourseCatalogue'
import { CourseDetail } from './pages/lms/CourseDetail'
import { LessonReader } from './pages/lms/LessonReader'
import { AssessmentRunner } from './pages/lms/AssessmentRunner'
import { MyLearning } from './pages/lms/MyLearning'
import { LearningPaths } from './pages/lms/LearningPaths'
import { Certificates } from './pages/lms/Certificates'
import { CertificateDetail } from './pages/lms/CertificateDetail'
import { Achievements } from './pages/lms/Achievements'
import { VerifyCertificate } from './pages/lms/VerifyCertificate'
import { AdminLearningDashboard } from './pages/admin/LearningDashboard'
import { AdminLearningCourses } from './pages/admin/LearningCourses'
import { AdminLearningCourse } from './pages/admin/LearningCourse'
import { AdminLearningPracticals } from './pages/admin/LearningPracticals'
import { AdminLearningCertificates } from './pages/admin/LearningCertificates'
import { AdminLearningAchievements } from './pages/admin/LearningAchievements'
import { ActivitiesHub } from './pages/member/ActivitiesHub'
import { MemberProfile } from './pages/member/Profile'
import { EditProfile } from './pages/member/EditProfile'
import { ChangePassword } from './pages/member/ChangePassword'
import { MyProjects } from './pages/member/MyProjects'
import { ProjectForm } from './pages/member/ProjectForm'
import { DigitalId } from './pages/member/DigitalId'
import { Rewards } from './pages/member/Rewards'
import { Membership } from './pages/member/Membership'
import { Teams } from './pages/member/Teams'
import { CompetitionDetail, CompetitionLeaderboard } from './pages/member/Competitions'
import { CompetitionsHub } from './pages/member/CompetitionHub'
import { RankingsHub } from './pages/member/Rankings'
import { MemberSettings } from './pages/member/Settings'
import { PointsTransactions } from './pages/member/PointsTransactions'
import { MemberNotifications, MemberNotificationDetail } from './pages/member/Notifications'
import { MemberEvents } from './pages/member/Events'
import { SessionsTimetable, SessionInstructors, SessionReport } from './pages/member/Sessions'
import { Warmups, WarmupDetail, WarmupTake, WarmupResult, WarmupLeaderboard } from './pages/member/Warmups'
import { MemberElections, MemberElectionDetail, ElectionApply, ElectionVote, ElectionResults } from './pages/member/Elections'
import { QuizmasterDashboard, QuizBuilder, CreateQuiz } from './pages/quizmaster/Quizmaster'
import { AdminDashboard } from './pages/admin/Dashboard'
import { AdminReports } from './pages/admin/Reports'
import { AdminMembers, AdminMemberDetail } from './pages/admin/Members'
import { AdminMemberIds, AdminScanId } from './pages/admin/MemberIds'
import { AdminPayments } from './pages/admin/Payments'
import { AdminFinanceDesk } from './pages/admin/FinanceDesk'
import { AdminFinance, AdminFinancialPeriod, AdminFinancialCategories, AdminFinancialReports } from './pages/admin/Finance'
import { AdminRewards, AdminTrophies } from './pages/admin/Rewards'
import { AdminNews } from './pages/admin/News'
import { AdminBlogs } from './pages/admin/Blogs'
import { AdminLeaders } from './pages/admin/Leaders'
import { AdminGallery } from './pages/admin/Gallery'
import { AdminEvents, AdminEventCheckin } from './pages/admin/Events'
import { AdminEventGallery } from './pages/admin/EventGallery'
import { AdminRsvps } from './pages/admin/Rsvps'
import { AdminSessions, AdminSessionReports } from './pages/admin/Sessions'
import { AdminElections, AdminPositions, AdminElectionDetail } from './pages/admin/Elections'
import { AdminCompetitions, AdminCompetitionDetail } from './pages/admin/Competitions'
import { AdminQuizzes, AdminQuizDetail, AdminQuizAnalytics, AdminQuizSettings } from './pages/admin/Quizzes'
import { AdminProjects } from './pages/admin/Projects'
import { AdminTechnologies } from './pages/admin/Technologies'
import { AdminTeams, AdminTeamDetail } from './pages/admin/Teams'
import { AdminMessages, AdminMessageDetail } from './pages/admin/Messages'
import { AdminNewsletter } from './pages/admin/Newsletter'
import { AdminSettings, AdminProfile } from './pages/admin/Settings'
import { KiutbotProvider, KiutbotWidget } from './features/kiutbot'

/* Member navigation: five primary destinations with Settings anchored at the
   bottom of the rail. Profile, digital ID, membership, rewards and elections are
   reached contextually; notifications stay in the navbar bell. Every route that
   existed before is preserved for existing links. */
const memberNav: NavSection[] = [
  {
    label: '',
    items: [
      { label: 'Home', to: '/member', icon: House, end: true },
      {
        label: 'Learning Hub',
        to: '/member/learning',
        icon: BookOpenCheck,
        match: ['/member/learning', '/member/quizzes', '/member/sessions'],
      },
      {
        label: 'Activities',
        to: '/member/activities',
        icon: Activity,
        match: ['/member/activities', '/member/projects'],
      },
      {
        label: 'Competitions',
        to: '/member/competitions',
        icon: Trophy,
        match: ['/member/competitions'],
      },
      {
        label: 'Membership',
        to: '/member/membership',
        icon: Crown,
        match: ['/member/membership'],
      },
      {
        label: 'Rankings',
        to: '/member/rankings',
        icon: BarChart3,
        match: ['/member/rankings', '/member/teams'],
      },
    ],
  },
]

const adminNav: NavSection[] = [
  { label: 'Overview', items: [{ label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true }] },
  {
    label: 'People',
    items: [
      { label: 'Members', to: '/admin/members', icon: UserRound },
      { label: 'Member IDs', to: '/admin/member-ids', icon: IdCard },
      { label: 'Scan ID', to: '/admin/scan-id', icon: ScanLine },
      { label: 'Reports', to: '/admin/reports', icon: TriangleAlert },
    ],
  },
  {
    label: 'Programmes',
    items: [
      { label: 'Events', to: '/admin/events', icon: CalendarDays },
      { label: 'RSVPs', to: '/admin/rsvps', icon: ClipboardList },
      { label: 'Sessions', to: '/admin/sessions', icon: BookOpenCheck },
      { label: 'Learning', to: '/admin/learning', icon: BookOpenCheck },
      { label: 'Competitions', to: '/admin/competitions', icon: Trophy },
      { label: 'Elections', to: '/admin/elections', icon: Vote },
      { label: 'Quizzes', to: '/admin/quizzes', icon: Sparkles },
      { label: 'Teams', to: '/admin/teams', icon: Users },
    ],
  },
  {
    label: 'Content',
    items: [
      { label: 'News', to: '/admin/news', icon: Newspaper },
      { label: 'Blogs', to: '/admin/blogs', icon: FileText },
      { label: 'Leaders', to: '/admin/leaders', icon: BadgeCheck },
      { label: 'Gallery', to: '/admin/gallery', icon: Images },
      { label: 'Projects', to: '/admin/projects', icon: FolderGit2 },
      { label: 'Technologies', to: '/admin/technologies', icon: Layers },
    ],
  },
  {
    label: 'Operations',
    items: [
      { label: 'Payments', to: '/admin/payments', icon: Wallet },
      { label: 'Finance & membership', to: '/admin/finance-desk', icon: FileBarChart2 },
      { label: 'Finance', to: '/admin/financial', icon: FileBarChart2 },
      { label: 'Rewards', to: '/admin/rewards/history', icon: Award },
      { label: 'Messages', to: '/admin/messages', icon: MessageSquare },
      { label: 'Newsletter', to: '/admin/newsletter', icon: Mail },
    ],
  },
  {
    label: 'System',
    items: [{ label: 'Admin profile', to: '/admin/profile', icon: ShieldCheck }],
  },
]

const quizmasterNav: NavSection[] = [
  { label: 'Quizmaster', items: [{ label: 'Dashboard', to: '/quizmaster', icon: LayoutDashboard, end: true }, { label: 'Create quiz', to: '/quizmaster/quizzes/create', icon: Sparkles }] },
  { label: 'Member area', items: [{ label: 'Member dashboard', to: '/member', icon: Gauge }, { label: 'Warmups', to: '/member/quizzes', icon: BookOpenCheck }] },
]

function PublicLayout() {
  const { pathname } = useLocation()

  /* Public pages use the shared day/night mode: fresh by day, midnight by night. */
  usePublicTheme()

  /* Scroll reveals: elements opt in with data-reveal. Re-observed after each route change. */
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'))
    if (!nodes.length) return

    const reduced =
      typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reduced || typeof IntersectionObserver === 'undefined') {
      nodes.forEach((node) => node.setAttribute('data-revealed', 'true'))
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.setAttribute('data-revealed', 'true')
          observer.unobserve(entry.target)
        })
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.06 },
    )

    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [pathname])

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main" className="flex-1">
        <div key={pathname} className="page-enter">
          <Outlet />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}

function RequireRole({ roles, children }: { roles: string[]; children: React.ReactNode }) {
  const { user, status } = useAuth()
  const { showRoleDenied } = useAppError()
  const location = useLocation()
  const denied = Boolean(user && !roles.includes(user.role))
  const scope = roles.includes('admin') ? 'admin' : roles.includes('quizmaster') ? 'quizmaster' : 'general'

  /* A recoverable role mismatch keeps the member's dashboard context: the guard
     returns to their home dashboard and the shared host opens the explanation
     dialog, rather than replacing the app with a standalone error page. */
  useEffect(() => {
    if (denied) showRoleDenied(scope)
  }, [denied, scope, showRoleDenied])

  /* The session is read from the server on every page load. Until that answer
     arrives, redirecting would bounce a signed-in member to the login page. */
  if (status === 'loading') {
    /* The destination shell, drawn before the session answer arrives: no white
       screen and no jump when the real dashboard replaces it. */
    return <BootLoadingScreen />
  }
  if (!user) {
    /* A signed-out visitor exploring the demo keeps every dashboard link inside
       the demo. This is a redirect to the public preview, never access: no
       session is created and the record data stays local to the browser. */
    const demo = previewSessionRole()
    if (demo && dashboardRoleFor(location.pathname) === demo) {
      return (
        <Navigate
          to={`${previewTwin(location.pathname, demo)}${location.search}${location.hash}`}
          replace
        />
      )
    }
    const next = `${location.pathname}${location.search}${location.hash}`
    return <Navigate to={`/auth/login?next=${encodeURIComponent(next)}`} replace />
  }
  if (denied) return <Navigate to={homeForRole(user.role)} replace />
  return <>{children}</>
}

/**
 * Route-aware scroll restoration.
 *
 * The position is recorded for the current history entry while the visitor
 * scrolls. A POP (browser or navbar back/forward) restores it after the
 * destination has rendered, retrying briefly while data grows the page; a new
 * navigation starts at the top. Native restoration is disabled so the two do
 * not fight over the same scroll position.
 */
function ScrollRestoration() {
  const location = useLocation()
  const navigationType = useNavigationType()
  const positions = useRef(new Map<string, number>())

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
    }
  }, [])

  useEffect(() => {
    const key = location.key
    const save = () => positions.current.set(key, window.scrollY)
    save()
    window.addEventListener('scroll', save, { passive: true })
    return () => window.removeEventListener('scroll', save)
  }, [location.key])

  useEffect(() => {
    if (location.hash) {
      const element = document.getElementById(location.hash.slice(1))
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
    }
    if (navigationType !== 'POP') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
      return
    }
    const target = positions.current.get(location.key) ?? 0
    let attempt = 0
    let frame = 0
    let timer = 0
    const restore = () => {
      window.scrollTo({ top: target, behavior: 'instant' as ScrollBehavior })
      attempt += 1
      if (attempt < 5) timer = window.setTimeout(restore, 90)
    }
    frame = window.requestAnimationFrame(restore)
    return () => {
      window.cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
  }, [location.key, location.hash, navigationType])

  return null
}

/** The notification badge counts what the server reports; it never shows a sample number. */
function useUnreadNotifications() {
  const [unread, setUnread] = useState(0)
  useEffect(() => {
    let active = true
    memberApi
      .notifications()
      .then((page) => {
        if (active) setUnread(page.unread)
      })
      .catch(() => {
        if (active) setUnread(0)
      })
    return () => {
      active = false
    }
  }, [])
  return unread
}

function MemberLayout() {
  const unread = useUnreadNotifications()
  return (
    <AppShell
      nav={memberNav}
      areaLabel="Member dashboard"
      areaTone="member"
      homeTo="/member"
      profileTo="/member/profile"
      notificationsTo="/member/notifications"
      settingsTo="/member/settings"
      unread={unread}
    />
  )
}

function AdminLayout() {
  return (
    <AppShell
      nav={adminNav}
      areaLabel="Admin dashboard"
      areaTone="admin"
      homeTo="/admin"
      profileTo="/admin/profile"
      notificationsTo="/admin/messages"
      settingsTo="/admin/settings"
      unread={4}
    />
  )
}

function QuizmasterLayout() {
  const unread = useUnreadNotifications()
  return (
    <AppShell
      nav={quizmasterNav}
      areaLabel="Quizmaster"
      areaTone="quizmaster"
      homeTo="/quizmaster"
      profileTo="/member/profile"
      notificationsTo="/member/notifications"
      unread={unread}
    />
  )
}

/* The dashboard route table is shared by the authenticated dashboard and its
   public preview, so the preview can never drift from the real pages. */
type AppRoute = { index?: boolean; path?: string; element: React.ReactNode }

const memberRoutes: AppRoute[] = [
  { index: true, element: <MemberDashboard /> },
  { path: 'settings', element: <MemberSettings /> },
  { path: 'members/:username', element: <MemberProfilePage embedded /> },
  { path: 'learning', element: <LearningHome /> },
  { path: 'learning/courses', element: <CourseCatalogue /> },
  { path: 'learning/courses/:courseId', element: <CourseDetail /> },
  { path: 'learning/courses/:courseId/lessons/:lessonId', element: <LessonReader /> },
  { path: 'learning/courses/:courseId/assessments/:assessmentId', element: <AssessmentRunner /> },
  { path: 'learning/my-learning', element: <MyLearning /> },
  { path: 'learning/paths', element: <LearningPaths /> },
  { path: 'learning/certificates', element: <Certificates /> },
  { path: 'learning/certificates/:certificateId', element: <CertificateDetail /> },
  { path: 'learning/achievements', element: <Achievements /> },
  { path: 'activities', element: <ActivitiesHub /> },
  { path: 'profile', element: <MemberProfile /> },
  { path: 'edit-profile', element: <EditProfile /> },
  { path: 'change-password', element: <ChangePassword /> },
  { path: 'projects', element: <MyProjects /> },
  { path: 'projects/add', element: <ProjectForm /> },
  { path: 'projects/edit/:id', element: <ProjectForm /> },
  { path: 'digital-id', element: <DigitalId /> },
  { path: 'rewards', element: <Rewards /> },
  { path: 'membership', element: <Membership /> },
  { path: 'teams', element: <Teams /> },
  { path: 'competitions', element: <CompetitionsHub /> },
  { path: 'competitions/weekly', element: <CompetitionsHub /> },
  { path: 'competitions/monthly', element: <CompetitionsHub /> },
  { path: 'competitions/:id', element: <CompetitionDetail /> },
  { path: 'competitions/:id/leaderboard', element: <CompetitionLeaderboard /> },
  { path: 'rankings', element: <RankingsHub /> },
  { path: 'rankings/points-transactions', element: <PointsTransactions /> },
  { path: 'notifications', element: <MemberNotifications /> },
  { path: 'notifications/:id', element: <MemberNotificationDetail /> },
  { path: 'events', element: <MemberEvents /> },
  { path: 'sessions/timetable', element: <SessionsTimetable /> },
  { path: 'sessions/instructors', element: <SessionInstructors /> },
  { path: 'sessions/:id/report', element: <SessionReport /> },
  { path: 'quizzes', element: <Warmups /> },
  { path: 'quizzes/:id', element: <WarmupDetail /> },
  { path: 'quizzes/:id/take', element: <WarmupTake /> },
  { path: 'quizzes/:id/result', element: <WarmupResult /> },
  { path: 'quizzes/:id/leaderboard', element: <WarmupLeaderboard /> },
  { path: 'elections', element: <MemberElections /> },
  { path: 'elections/:id', element: <MemberElectionDetail /> },
  { path: 'elections/:id/apply/:positionId', element: <ElectionApply /> },
  { path: 'elections/:id/vote', element: <ElectionVote /> },
  { path: 'elections/:id/results', element: <ElectionResults /> },
]

const adminRoutes: AppRoute[] = [
  { index: true, element: <AdminDashboard /> },
  { path: 'members', element: <AdminMembers /> },
  { path: 'members/:id', element: <AdminMemberDetail /> },
  { path: 'member-ids', element: <AdminMemberIds /> },
  { path: 'scan-id', element: <AdminScanId /> },
  { path: 'reports', element: <AdminReports /> },
  { path: 'payments', element: <AdminPayments /> },
  { path: 'finance-desk', element: <AdminFinanceDesk /> },
  { path: 'financial', element: <AdminFinance /> },
  { path: 'financial/categories', element: <AdminFinancialCategories /> },
  { path: 'financial/reports', element: <AdminFinancialReports /> },
  { path: 'financial/:periodId', element: <AdminFinancialPeriod /> },
  { path: 'rewards/history', element: <AdminRewards /> },
  { path: 'rewards/trophies', element: <AdminTrophies /> },
  { path: 'news', element: <AdminNews /> },
  { path: 'blogs', element: <AdminBlogs /> },
  { path: 'leaders', element: <AdminLeaders /> },
  { path: 'gallery', element: <AdminGallery /> },
  { path: 'events', element: <AdminEvents /> },
  { path: 'events/:eventId/checkin', element: <AdminEventCheckin /> },
  { path: 'events/:eventId/gallery', element: <AdminEventGallery /> },
  { path: 'rsvps', element: <AdminRsvps /> },
  { path: 'sessions', element: <AdminSessions /> },
  { path: 'sessions/reports', element: <AdminSessionReports /> },
  { path: 'elections', element: <AdminElections /> },
  { path: 'elections/positions', element: <AdminPositions /> },
  { path: 'elections/:id', element: <AdminElectionDetail /> },
  { path: 'competitions', element: <AdminCompetitions /> },
  { path: 'competitions/:id', element: <AdminCompetitionDetail /> },
  { path: 'quizzes', element: <AdminQuizzes /> },
  { path: 'learning', element: <AdminLearningDashboard /> },
  { path: 'learning/courses', element: <AdminLearningCourses /> },
  { path: 'learning/courses/:courseId', element: <AdminLearningCourse /> },
  { path: 'learning/practicals', element: <AdminLearningPracticals /> },
  { path: 'learning/certificates', element: <AdminLearningCertificates /> },
  { path: 'learning/achievements', element: <AdminLearningAchievements /> },
  { path: 'quizzes/analytics', element: <AdminQuizAnalytics /> },
  { path: 'quizzes/settings', element: <AdminQuizSettings /> },
  { path: 'quizzes/:id', element: <AdminQuizDetail /> },
  { path: 'projects', element: <AdminProjects /> },
  { path: 'technologies', element: <AdminTechnologies /> },
  { path: 'teams', element: <AdminTeams /> },
  { path: 'teams/:id', element: <AdminTeamDetail /> },
  { path: 'messages', element: <AdminMessages /> },
  { path: 'messages/:batchId', element: <AdminMessageDetail /> },
  { path: 'newsletter', element: <AdminNewsletter /> },
  { path: 'settings', element: <AdminSettings /> },
  { path: 'profile', element: <AdminProfile /> },
]

function renderAppRoute(route: AppRoute, position: number) {
  return (
    <Route
      key={route.path ?? `index-${position}`}
      index={route.index}
      path={route.path}
      element={route.element}
    />
  )
}

/** The same navigation, pointed at the preview copy of each destination. */
function previewNav(nav: NavSection[], role: PreviewRole): NavSection[] {
  const base = PREVIEW_PREFIX[role]
  const original = role === 'member' ? '/member' : '/admin'
  return nav.map((section) => ({
    ...section,
    items: section.items.map((item) => ({
      ...item,
      to: item.to === original ? base : `${base}${item.to.slice(original.length)}`,
    })),
  }))
}

const previewMemberNav = previewNav(memberNav, 'member')
const previewAdminNav = previewNav(adminNav, 'admin')

/** The chat assistant talks to its own backend, so the demo previews leave it
    asleep rather than opening a connection a visitor cannot use. */
function AssistWidget() {
  const { pathname } = useLocation()
  if (previewRoleFor(pathname)) return null
  return <KiutbotWidget />
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppErrorProvider>
          <ToastProvider>
            <TooltipProvider>
            {/* KIUTBOT is mounted once, globally, exactly like the original
                widget in the site-wide base template. */}
            <KiutbotProvider>
            <ScrollRestoration />
            <Routes>
              <Route element={<PublicLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/home" element={<Navigate to="/" replace />} />
                <Route path="/about" element={<About />} />
                <Route path="/projects" element={<Projects />} />
                <Route path="/topics" element={<Topics />} />
                <Route path="/learn" element={<Learn />} />
                <Route path="/leaders" element={<Leaders />} />
                <Route path="/members" element={<Members />} />
                <Route path="/members/:username" element={<MemberProfilePage />} />
                <Route path="/students" element={<Students />} />
                <Route path="/alumni" element={<Alumni />} />
                <Route path="/elections" element={<Elections />} />
                <Route path="/elections/:id" element={<ElectionDetail />} />
                <Route path="/news" element={<News />} />
                <Route path="/news/:id" element={<NewsDetail />} />
                <Route path="/events" element={<Events />} />
                <Route path="/events/:id" element={<EventDetail />} />
                <Route path="/events/:id/rsvp" element={<EventRsvp />} />
                <Route path="/blogs" element={<Blogs />} />
                <Route path="/blogs/:slug" element={<BlogPost />} />
                <Route path="/gallery" element={<Gallery />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/verify-id" element={<VerifyId />} />
                <Route path="/verify-id/:memberId" element={<VerifyId />} />
                <Route path="/verify-certificate" element={<VerifyCertificate />} />
                <Route path="/verify-certificate/:certificateId" element={<VerifyCertificate />} />
              </Route>

              <Route path="/auth" element={<AuthLayout />}>
                <Route path="login" element={<Login />} />
                <Route path="register" element={<Register />} />
                <Route path="forgot-password" element={<ForgotPassword />} />
                <Route path="reset-password/:token" element={<ResetPassword />} />
                <Route path="reset-password" element={<ResetPassword />} />
              </Route>

              <Route
                path="/member"
                element={
                  <RequireRole roles={['member', 'admin', 'quizmaster']}>
                    <MemberLayout />
                  </RequireRole>
                }
              >
                {memberRoutes.map(renderAppRoute)}
              </Route>

              {/* Public member dashboard preview: the same pages, opened without
                  a session and fed by local sample records. */}
              <Route
                path="/preview/member"
                element={
                  <PreviewShell
                    role="member"
                    nav={previewMemberNav}
                    areaLabel="Member dashboard preview"
                    homeTo="/preview/member"
                    profileTo="/preview/member/profile"
                    notificationsTo="/preview/member/notifications"
                    settingsTo="/preview/member/settings"
                    unread={2}
                    identity={MEMBER_PREVIEW_IDENTITY}
                  />
                }
              >
                {memberRoutes.map(renderAppRoute)}
              </Route>

              <Route
                path="/admin"
                element={
                  <RequireRole roles={['admin']}>
                    <AdminLayout />
                  </RequireRole>
                }
              >
                {adminRoutes.map(renderAppRoute)}
              </Route>

              {/* Public admin dashboard preview: the same console screens, with
                  synthetic statistics only and no administrative session. */}
              <Route
                path="/preview/admin"
                element={
                  <PreviewShell
                    role="admin"
                    nav={previewAdminNav}
                    areaLabel="Admin dashboard preview"
                    homeTo="/preview/admin"
                    profileTo="/preview/admin/profile"
                    notificationsTo="/preview/admin/messages"
                    settingsTo="/preview/admin/settings"
                    unread={4}
                    identity={ADMIN_PREVIEW_IDENTITY}
                  />
                }
              >
                {adminRoutes.map(renderAppRoute)}
              </Route>

              <Route
                path="/quizmaster"
                element={
                  <RequireRole roles={['quizmaster', 'admin']}>
                    <QuizmasterLayout />
                  </RequireRole>
                }
              >
                <Route index element={<QuizmasterDashboard />} />
                <Route path="quizzes/create" element={<CreateQuiz />} />
                <Route path="quizzes/:id/builder" element={<QuizBuilder />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
            <AssistWidget />
            </KiutbotProvider>
            </TooltipProvider>
          </ToastProvider>
        </AppErrorProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
