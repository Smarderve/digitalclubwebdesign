/**
 * Public dashboard preview: synthetic records, served from the browser.
 *
 * The member and admin previews render the real dashboard pages. Those pages
 * read through `apiRequest`, so this module answers the same paths with fixed
 * sample records instead of a network call. Nothing here is fetched, stored or
 * written: every value is a constant, and every mutating request is refused.
 *
 * Real authentication is untouched. A preview visitor has no session, no token
 * and no role; the preview routes never pass the authenticated guards, and the
 * records below never contain a real member's details.
 */

import type {
  CompetitionDetail,
  CompetitionLeaderboard,
  CompetitionList,
  DashboardData,
  DigitalId,
  ElectionDetail,
  ElectionList,
  ElectionResults,
  Instructor,
  MemberEvent,
  MemberProject,
  MembershipData,
  NotificationPage,
  QuizDetail,
  QuizLeaderboard,
  QuizSummary,
  RankingsData,
  RewardTransaction,
  RewardsData,
  SelfProfile,
  TeamDetail,
  TeamsData,
  Timetable,
  MemberNotification,
} from './memberApi'
import type { AdminDashboard, AdminMember, AdminMemberDetail, AdminMemberPage } from './adminApi'
import {
  demoAdminNews,
  demoMember,
  demoNotifications,
  demoRewardHistory,
  demoTeam,
  demoTeams,
  demoUsers,
} from '../data/demo'

/* ------------------------------------------------------------ preview mode */

export type PreviewRole = 'member' | 'admin'

export const PREVIEW_PREFIX: Record<PreviewRole, string> = {
  member: '/preview/member',
  admin: '/preview/admin',
}

export function previewRoleFor(pathname: string): PreviewRole | null {
  if (pathname === '/preview/member' || pathname.startsWith('/preview/member/')) return 'member'
  if (pathname === '/preview/admin' || pathname.startsWith('/preview/admin/')) return 'admin'
  return null
}

export function isPreviewPath(pathname = window.location.pathname) {
  return previewRoleFor(pathname) !== null
}

/** `/member/learning` → `/preview/member/learning`, for links inside the demo. */
export function previewTwin(pathname: string, role: PreviewRole) {
  const base = PREVIEW_PREFIX[role]
  const original = role === 'member' ? '/member' : '/admin'
  if (pathname === original) return base
  return pathname.startsWith(`${original}/`) ? `${base}${pathname.slice(original.length)}` : base
}

/** Dashboard paths that the preview keeps inside the demo instead of the guards. */
export function dashboardRoleFor(pathname: string): PreviewRole | null {
  if (pathname === '/member' || pathname.startsWith('/member/')) return 'member'
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return 'admin'
  return null
}

/* A visit to a preview is remembered for this tab only. It lets a link that
   still points at `/member/…` fall back into the preview instead of a sign-in
   page. It grants nothing: no session, no role, no server access. */
let previewSession: PreviewRole | null = null

export function markPreviewSession(role: PreviewRole | null) {
  previewSession = role
}

export function previewSessionRole() {
  return previewSession
}

/* ------------------------------------------------------------ identities */

export const MEMBER_PREVIEW_IDENTITY = {
  role: 'member' as const,
  name: demoMember.name,
  email: demoMember.email,
  plan: 'Premium' as const,
}

export const ADMIN_PREVIEW_IDENTITY = {
  role: 'admin' as const,
  name: 'Daniel Mushi',
  email: 'admin@digitalclub.kiut.ac.tz',
  plan: null,
}

/* -------------------------------------------------------- member records */

const membershipPlan = {
  id: 'premium' as const,
  name: 'Digital Club Premium',
  tier: 'premium' as const,
  active: true,
}

const membershipState = {
  state: 'valid' as const,
  plan: membershipPlan,
  valid_from: '2026-02-12',
  valid_until: '2026-12-31',
  days_remaining: 30,
  payment_pending: false,
}

const membershipPayment = {
  id: 3,
  amount: 10000,
  method: 'mobile_money',
  plan: 'premium',
  semester: '2026/2027 semester 1',
  reference: 'MP-88214',
  status: 'verified' as const,
  source: 'member' as const,
  proof_uploaded: false,
  period: { start: '2026-02-12', end: '2026-12-31' },
  recorded_at: '2026-02-12T09:14:00',
  verified_at: '2026-02-13T11:02:00',
  rejection_reason: null,
  active: true,
  days_remaining: 30,
}

const membership: MembershipData = {
  ...membershipState,
  days_expired: 0,
  latest_payment: membershipPayment,
  pending_payment: null,
  payments: [
    membershipPayment,
    {
      ...membershipPayment,
      id: 2,
      semester: '2025/2026 semester 2',
      reference: 'MP-71330',
      recorded_at: '2025-10-12T10:20:00',
      verified_at: '2025-10-13T08:45:00',
      period: { start: '2025-10-12', end: '2026-02-11' },
      active: false,
      days_remaining: null,
    },
  ],
  config: {
    plan: {
      id: 'premium',
      name: 'Digital Club Premium',
      price: 10000,
      currency: 'TZS',
      billing_period: 'semester',
      renewal: 'manual',
    },
    semester: {
      label: '2026/2027 semester 1',
      start: '2026-08-01',
      end: '2026-12-31',
      configured: true,
    },
    methods: [
      {
        id: 'mobile_money',
        label: 'Mobile money',
        instructions: 'Send the fee to the club number, then record the reference below.',
        configured: true,
      },
      {
        id: 'manual',
        label: 'Cash at the club desk',
        instructions: 'Pay at the club desk and attach a photo of the receipt.',
        configured: true,
      },
    ],
    proof_required: false,
    contact_email: 'treasurer@digitalclub.kiut.ac.tz',
    contact_phone: '+255 716 153 399',
  },
}

const rewardHistory: RewardTransaction[] = demoRewardHistory.map((row) => ({
  id: row.id,
  points: row.points,
  reason: row.reason,
  type: row.type,
  awarded_at: `${row.date}T10:00:00`,
}))

const dashboard: DashboardData = {
  greeting_name: 'Amina',
  membership: membershipState,
  points: demoMember.points,
  rank: demoMember.rank,
  tier: { name: 'Builder', points_required: 250 },
  next_tier: { name: 'Mentor', points_required: 600, points_remaining: 120 },
  profile_completion: { required: false, missing_fields: [], percent: demoMember.profileCompletion },
  active_quiz: {
    id: 1,
    title: 'React Fundamentals Warmup',
    topic: 'Components, state and props',
    scheduled_start_at: '2026-11-18T08:00:00',
    duration_minutes: 10,
  },
  next_event: {
    id: 21,
    title: 'React Fundamentals — Week 06',
    starts_at: '2026-11-25T16:00:00',
    venue: 'Computer Lab 2',
  },
  current_week: {
    id: 6,
    title: 'Week 06 — React fundamentals',
    week_start: '2026-11-23',
    week_end: '2026-11-28',
  },
  recent_rewards: rewardHistory.slice(0, 4),
  team: { id: 1, name: demoTeam.name, is_leader: false, members_count: demoTeam.members.length },
  unread: 2,
}

const profile: SelfProfile = {
  id: demoMember.id,
  full_name: demoMember.name,
  title: demoMember.title,
  bio: demoMember.bio,
  email: demoMember.email,
  phone: demoMember.phone,
  course: demoMember.course,
  year: demoMember.year,
  status: demoMember.status,
  avatar_url: null,
  avatar: { kind: 'default', url: null, icon: null, variant: 'neutral', theme: 'forest' },
  gender: 'rather_not_say',
  avatar_icon: null,
  avatar_theme: 'forest',
  github: demoMember.github,
  linkedin: demoMember.linkedin,
  areas_of_interest: demoMember.areasOfInterest,
  projects: ['Library Seat Finder', 'Timetable Reminder Bot'],
  member_number: demoMember.memberId,
  joined_at: demoMember.joined,
  updated_at: '2026-11-20T09:30:00',
  membership: membershipState,
  privacy: {
    profile_visibility: 'public',
    discoverable: true,
    sections: {
      bio: true,
      skills: true,
      interests: true,
      links: true,
      projects: true,
      achievements: true,
    },
  },
}

const digitalId: DigitalId = {
  member_number: demoMember.memberId,
  display_name: demoMember.name,
  course: demoMember.course,
  year: demoMember.year,
  status: 'active',
  issued_at: demoMember.digitalId.issued,
  valid_until: demoMember.digitalId.validThrough,
  verify_url: `digitalclub.kiut.ac.tz/verify-id/${demoMember.memberId}`,
  qr_payload: demoMember.memberId,
  image_urls: { front: null, back: null },
}

const rewards: RewardsData = {
  points: demoMember.points,
  rank: demoMember.rank,
  tier: { name: 'Builder', points_required: 250 },
  next_trophy: { name: 'Community Builder', points_required: 600, points_remaining: 120 },
  trophies: [
    {
      id: 1,
      name: 'First Commit',
      description: 'Awarded for your first approved project contribution.',
      points_required: 50,
      earned: true,
      earned_at: '2025-11-01',
    },
    {
      id: 2,
      name: 'Warmup Regular',
      description: 'Complete five warmup quizzes in a semester.',
      points_required: 100,
      earned: true,
      earned_at: '2026-02-18',
    },
    {
      id: 3,
      name: 'Podium Finish',
      description: 'Place in the top three of a weekly competition.',
      points_required: 150,
      earned: true,
      earned_at: '2026-11-16',
    },
    {
      id: 4,
      name: 'Community Builder',
      description: 'Mentor a new member through their first project.',
      points_required: 600,
      earned: false,
      earned_at: null,
    },
  ],
}

const projects: MemberProject[] = [
  {
    id: 1,
    title: 'Library Seat Finder',
    description:
      'A small web app that shows which seats are free in the KIUT library using a simple check-in form and a live occupancy view.',
    cover_url: null,
    technologies: ['React', 'TypeScript', 'Firebase'],
    links: { github: 'https://github.com/amina-dev/library-seat-finder', demo: null },
    is_public: true,
    is_featured: true,
    created_at: '2026-11-12T09:00:00',
  },
  {
    id: 2,
    title: 'Timetable Reminder Bot',
    description:
      'A Telegram bot that reads a course timetable and sends reminders before each class. Built as a first-year side project.',
    cover_url: null,
    technologies: ['Python', 'SQLite', 'Telegram API'],
    links: { github: null, demo: null },
    is_public: false,
    is_featured: false,
    created_at: '2026-10-28T14:20:00',
  },
  {
    id: 3,
    title: 'Campus Map Prototype',
    description: 'An interactive campus map for new students, built during the semester workshop.',
    cover_url: null,
    technologies: ['JavaScript', 'Leaflet'],
    links: { github: 'https://github.com/amina-dev/campus-map', demo: null },
    is_public: true,
    is_featured: false,
    created_at: '2026-09-19T11:05:00',
  },
]

const events: MemberEvent[] = [
  {
    id: 21,
    title: 'React Fundamentals — Week 06',
    description: 'Core session on components, props and state.',
    starts_at: '2026-11-25T16:00:00',
    ends_at: '2026-11-25T17:30:00',
    venue: 'Computer Lab 2',
    category: 'Session',
    cover_url: null,
    capacity: 60,
    registered_count: 48,
    check_in_points: 20,
    rsvp: { status: 'approved', submitted_at: '2026-11-20T08:10:00', checked_in: false },
  },
  {
    id: 22,
    title: 'Monthly Build — Campus Utility App',
    description: 'Briefing and team formation for the monthly build.',
    starts_at: '2026-12-05T10:00:00',
    ends_at: '2026-12-05T12:00:00',
    venue: 'KIUT Tech Lab',
    category: 'Competition',
    cover_url: null,
    capacity: 80,
    registered_count: 26,
    check_in_points: 25,
    rsvp: { status: 'pending', submitted_at: '2026-11-26T09:00:00', checked_in: false },
  },
  {
    id: 7,
    title: 'AI Bootcamp',
    description: 'A full-day introduction to practical machine learning.',
    starts_at: '2026-03-30T09:00:00',
    ends_at: '2026-03-30T16:00:00',
    venue: 'Computer Lab 1',
    category: 'Workshop',
    cover_url: null,
    capacity: 200,
    registered_count: 86,
    check_in_points: 40,
    rsvp: { status: 'approved', submitted_at: '2026-03-18T10:00:00', checked_in: true },
  },
]

const timetable: Timetable = {
  week: { id: 6, title: 'Week 06 — React fundamentals', week_start: '2026-11-23', week_end: '2026-11-28' },
  days: [
    {
      date: '2026-11-23',
      sessions: [
        {
          id: 1,
          date: '2026-11-23',
          start_time: '2026-11-23T16:00:00',
          end_time: '2026-11-23T17:30:00',
          topic: 'Components and props',
          category: 'core',
          mode: 'In person',
          meeting_link: null,
          location: 'Computer Lab 2',
          status: 'published',
          instructor: { id: 9, display_name: 'Samuel Mwita' },
        },
      ],
    },
    {
      date: '2026-11-24',
      sessions: [
        {
          id: 2,
          date: '2026-11-24',
          start_time: '2026-11-24T16:00:00',
          end_time: '2026-11-24T17:30:00',
          topic: 'State and events',
          category: 'core',
          mode: 'In person',
          meeting_link: null,
          location: 'Computer Lab 2',
          status: 'published',
          instructor: { id: 4, display_name: 'Amina Juma' },
        },
      ],
    },
    {
      date: '2026-11-26',
      sessions: [
        {
          id: 3,
          date: '2026-11-26',
          start_time: '2026-11-26T15:00:00',
          end_time: '2026-11-26T17:00:00',
          topic: 'Build a study tracker',
          category: 'lab',
          mode: 'In person',
          meeting_link: null,
          location: 'KIUT Tech Lab',
          status: 'published',
          instructor: { id: 9, display_name: 'Samuel Mwita' },
        },
      ],
    },
    {
      date: '2026-11-28',
      sessions: [
        {
          id: 4,
          date: '2026-11-28',
          start_time: '2026-11-28T10:00:00',
          end_time: '2026-11-28T12:00:00',
          topic: 'Code review clinic',
          category: 'clinic',
          mode: 'Online',
          meeting_link: 'https://meet.example.org/clinic',
          location: null,
          status: 'published',
          instructor: { id: 5, display_name: 'Joseph Mtei' },
        },
      ],
    },
  ],
}

const instructors: Instructor[] = [
  {
    id: 9,
    display_name: 'Samuel Mwita',
    avatar_url: null,
    sessions: [
      { id: 1, date: '2026-11-23', start_time: '2026-11-23T16:00:00', topic: 'Components and props' },
      { id: 3, date: '2026-11-26', start_time: '2026-11-26T15:00:00', topic: 'Build a study tracker' },
    ],
  },
  {
    id: 4,
    display_name: 'Amina Juma',
    avatar_url: null,
    sessions: [{ id: 2, date: '2026-11-24', start_time: '2026-11-24T16:00:00', topic: 'State and events' }],
  },
  {
    id: 5,
    display_name: 'Joseph Mtei',
    avatar_url: null,
    sessions: [{ id: 4, date: '2026-11-28', start_time: '2026-11-28T10:00:00', topic: 'Code review clinic' }],
  },
]

const rankings: RankingsData = {
  leaderboard: [
    { rank: 1, member_id: 5, name: 'Joseph Mtei', course: 'Computer Science', year: 'Year 3', points: 640, warmups: 11, competitions: 4, team: 'Byte Builders' },
    { rank: 2, member_id: 6, name: 'Halima Nyoni', course: 'Cybersecurity', year: 'Year 2', points: 520, warmups: 8, competitions: 5, team: 'Null Pointers' },
    { rank: 3, member_id: 9, name: 'Samuel Mwita', course: 'Computer Science', year: 'Year 3', points: 720, warmups: 12, competitions: 3, team: 'Byte Builders' },
    { rank: 4, member_id: 4, name: 'Amina Juma', course: 'Computer Science', year: 'Year 2', points: 480, warmups: 9, competitions: 6, team: 'Byte Builders' },
    { rank: 5, member_id: 8, name: 'Grace Emmanuel', course: 'Information Technology', year: 'Year 2', points: 395, warmups: 7, competitions: 4, team: 'Stack Sisters' },
    { rank: 6, member_id: 7, name: 'Elias Mwansa', course: 'Software Engineering', year: 'Year 3', points: 310, warmups: 4, competitions: 2, team: 'Runtime Terrors' },
  ],
  my_entry: {
    rank: 4,
    member_id: 4,
    name: 'Amina Juma',
    course: 'Computer Science',
    year: 'Year 2',
    points: 480,
    warmups: 9,
    competitions: 6,
    team: 'Byte Builders',
  },
  teams: [
    { rank: 1, id: 1, name: 'Byte Builders', points: 1240, rating: 4.6, members_count: 4, participations: 6 },
    { rank: 2, id: 2, name: 'Null Pointers', points: 980, rating: 4.2, members_count: 3, participations: 5 },
    { rank: 3, id: 3, name: 'Stack Sisters', points: 860, rating: 4.5, members_count: 4, participations: 4 },
    { rank: 4, id: 4, name: 'Campus Labs', points: 310, rating: 3.8, members_count: 2, participations: 2 },
    { rank: 5, id: 5, name: 'Runtime Terrors', points: 220, rating: 3.1, members_count: 3, participations: 3 },
  ],
}

const notifications: MemberNotification[] = demoNotifications.map((item) => ({
  id: item.id,
  title: item.title,
  message: item.body,
  is_read: item.read,
  created_at: new Date(item.date).toISOString(),
  read_at: item.read ? new Date(item.date).toISOString() : null,
}))

const notificationPage: NotificationPage = {
  items: notifications,
  unread: notifications.filter((item) => !item.is_read).length,
  pagination: { page: 1, per_page: 20, total: notifications.length, pages: 1 },
}

/* ------------------------------------------------------- learning records */

const quizzes: QuizSummary[] = [
  {
    id: 1,
    title: 'React Fundamentals Warmup',
    description: 'A short warmup on components, props and state. Two attempts are allowed; your best score counts.',
    field_of_study: 'Web Development',
    topic: 'Components, state and props',
    duration_minutes: 10,
    total_questions: 4,
    scheduled_start_at: '2026-11-18T08:00:00',
    published_at: '2026-11-17T09:00:00',
    is_live: true,
    attempt: null,
    can_start: true,
  },
  {
    id: 2,
    title: 'Python Basics Warmup',
    description: 'Warmup covering Python data types, loops and functions. Open to all members.',
    field_of_study: 'Programming',
    topic: 'Data types and control flow',
    duration_minutes: 15,
    total_questions: 12,
    scheduled_start_at: '2026-11-24T08:00:00',
    published_at: '2026-11-23T09:00:00',
    is_live: true,
    attempt: {
      id: 12,
      status: 'submitted',
      score: 92,
      correct_count: 11,
      total_count: 12,
      started_at: '2026-11-24T18:02:00',
      expires_at: '2026-11-24T18:17:00',
      submitted_at: '2026-11-24T18:14:00',
    },
    can_start: false,
  },
  {
    id: 3,
    title: 'Networking Essentials',
    description: 'IP addressing, protocols and the campus network.',
    field_of_study: 'Networking',
    topic: 'IP addressing and protocols',
    duration_minutes: 12,
    total_questions: 10,
    scheduled_start_at: '2026-12-01T08:00:00',
    published_at: '2026-11-28T09:00:00',
    is_live: false,
    attempt: null,
    can_start: false,
  },
]

const quizQuestions = [
  {
    question: 'Which React feature lets a component remember values between renders?',
    options: ['State', 'Props', 'Context', 'Refs'],
  },
  {
    question: 'What is the correct way to pass data from a parent to a child component?',
    options: ['Using global variables', 'Through props', 'By editing the DOM directly', 'Through CSS classes'],
  },
  {
    question: 'Which hook is used to run a side effect after a render?',
    options: ['useState', 'useMemo', 'useEffect', 'useRef'],
  },
  {
    question: 'Why should list items have a stable `key` prop?',
    options: ['To style each item', 'To help React identify which items changed', 'To sort the list automatically', 'To make the list scrollable'],
  },
]

function quizDetail(id: number): QuizDetail | null {
  const summary = quizzes.find((quiz) => quiz.id === id)
  if (!summary) return null
  const { attempt, ...rest } = summary
  return {
    ...rest,
    attempt,
    questions: quizQuestions.slice(0, summary.total_questions).map((question, index) => ({
      id: index + 1,
      order: index + 1,
      type: 'multiple_choice',
      scenario: null,
      question: question.question,
      difficulty: 'easy',
      options: question.options.map((text, optionIndex) => ({
        id: index * 10 + optionIndex + 1,
        key: String.fromCharCode(65 + optionIndex),
        text,
      })),
    })),
    resources: [],
  }
}

const quizLeaderboard = (id: number): QuizLeaderboard => ({
  quiz: { id, title: quizzes.find((quiz) => quiz.id === id)?.title ?? 'Warmup' },
  participant_count: 48,
  rows: [
    { rank: 1, display_name: 'Joseph Mtei', score: 100, points_awarded: 60 },
    { rank: 2, display_name: 'Amina Juma', score: 92, points_awarded: 40 },
    { rank: 3, display_name: 'Halima Nyoni', score: 88, points_awarded: 25 },
    { rank: 4, display_name: 'Grace Emmanuel', score: 84, points_awarded: 10 },
  ],
  meta: { page: 1, per_page: 20, total: 4, pages: 1 },
})

/* --------------------------------------------------------- competitions */

const competitionEntries = [
  {
    id: 1,
    title: 'Weekly Challenge 06 — Array & String Patterns',
    category: 'Algorithms',
    frequency: 'weekly' as const,
    level: 1,
    status: 'published',
    starts_at: '2026-11-23T08:00:00',
    ends_at: '2026-11-29T18:00:00',
    submission_type: 'GitHub repository',
    requires_paid_membership: false,
    allowed_years: ['Year 1', 'Year 2'],
    enrolled: true,
    submission: null,
    reasons: ['Open to Year 1 and Year 2 members.', 'Submit a public repository link before the deadline.'],
    leaderboard_available: true,
  },
  {
    id: 2,
    title: 'Weekly Challenge 06 — Graph Traversal',
    category: 'Algorithms',
    frequency: 'weekly' as const,
    level: 2,
    status: 'judging',
    starts_at: '2026-11-16T08:00:00',
    ends_at: '2026-11-22T18:00:00',
    submission_type: 'GitHub repository',
    requires_paid_membership: true,
    allowed_years: ['Year 2', 'Year 3'],
    enrolled: true,
    submission: {
      id: 4,
      type: 'repository',
      value: 'https://github.com/amina-dev/graph-traversal',
      status: 'reviewed',
      submitted_at: '2026-11-21T15:40:00',
      final_score: 91,
      rank: 2,
      points_awarded: 80,
    },
    reasons: ['Premium membership is active.'],
    leaderboard_available: true,
  },
  {
    id: 4,
    title: 'Monthly Build — Campus Utility App',
    category: 'Product build',
    frequency: 'monthly' as const,
    level: 2,
    status: 'published',
    starts_at: '2026-12-01T08:00:00',
    ends_at: '2026-12-20T18:00:00',
    submission_type: 'Video demo',
    requires_paid_membership: true,
    allowed_years: ['Year 2', 'Year 3'],
    enrolled: false,
    submission: null,
    reasons: ['Teams of up to four members.'],
    leaderboard_available: false,
  },
  {
    id: 3,
    title: 'Weekly Challenge 05 — Dynamic Programming',
    category: 'Algorithms',
    frequency: 'weekly' as const,
    level: 1,
    status: 'finalized',
    starts_at: '2026-11-09T08:00:00',
    ends_at: '2026-11-15T18:00:00',
    submission_type: 'GitHub repository',
    requires_paid_membership: false,
    allowed_years: ['All members'],
    enrolled: true,
    submission: {
      id: 2,
      type: 'repository',
      value: 'https://github.com/amina-dev/dp-patterns',
      status: 'reviewed',
      submitted_at: '2026-11-14T20:10:00',
      final_score: 88.5,
      rank: 2,
      points_awarded: 80,
    },
    reasons: [],
    leaderboard_available: true,
  },
]

const competitionList = (frequency: 'weekly' | 'monthly'): CompetitionList => {
  const all = competitionEntries.filter((entry) => entry.frequency === frequency)
  return {
    frequency,
    active: all.filter((entry) => entry.status === 'published' || entry.status === 'judging'),
    past: all.filter((entry) => entry.status === 'finalized'),
  }
}

function competitionDetail(id: number): CompetitionDetail | null {
  const entry = competitionEntries.find((item) => item.id === id)
  if (!entry) return null
  return {
    ...entry,
    description: 'Solve the set problems and submit your work before the closing time. Judging follows the published criteria.',
    submission_max_mb: 10,
    assessment: {
      mode: 'Repository review',
      instructions: 'Push your solution to a public repository and submit the link.',
      link: null,
      location: null,
      date: entry.ends_at,
    },
    criteria: [
      { id: 1, name: 'Correctness', description: 'Solutions pass the published cases.', max_points: 50, weight_percent: 50 },
      { id: 2, name: 'Code clarity', description: 'Readable, well-organised code.', max_points: 30, weight_percent: 30 },
      { id: 3, name: 'Explanation', description: 'A short write-up of your approach.', max_points: 20, weight_percent: 20 },
    ],
    rewards: [
      { id: 1, rank_from: 1, rank_to: 1, percent: null, points: 120, title: 'First place', description: 'Top Guard badge' },
      { id: 2, rank_from: 2, rank_to: 2, percent: null, points: 80, title: 'Second place', description: null },
      { id: 3, rank_from: 3, rank_to: 3, percent: null, points: 50, title: 'Third place', description: null },
    ],
    sponsors: [{ name: 'KIUT', is_primary: true }],
    enrollment: entry.enrolled ? { status: 'enrolled', enrolled_at: '2026-11-16T09:00:00' } : null,
    team: entry.enrolled ? { id: 1, name: demoTeam.name, is_leader: false, enrolled: true } : null,
    eligibility: { allowed: true, reasons: entry.reasons },
  }
}

const competitionLeaderboard: CompetitionLeaderboard = {
  individuals: [
    { rank: 1, display_name: 'Joseph Mtei', avatar_url: null, course: 'Computer Science', year: 'Year 3', final_score: 94.5, is_winner: true, submitted_at: '2026-11-21T14:20:00' },
    { rank: 2, display_name: 'Amina Juma', avatar_url: null, course: 'Computer Science', year: 'Year 2', final_score: 91, is_winner: false, submitted_at: '2026-11-21T15:40:00' },
    { rank: 3, display_name: 'Halima Nyoni', avatar_url: null, course: 'Cybersecurity', year: 'Year 2', final_score: 88.5, is_winner: false, submitted_at: '2026-11-22T09:05:00' },
    { rank: 4, display_name: 'Grace Emmanuel', avatar_url: null, course: 'Information Technology', year: 'Year 2', final_score: 84, is_winner: false, submitted_at: '2026-11-22T12:10:00' },
  ],
  teams: [
    { rank: 1, display_name: 'Byte Builders', final_score: 92, members_count: 4 },
    { rank: 2, display_name: 'Null Pointers', final_score: 86, members_count: 3 },
  ],
}

/* -------------------------------------------------------------- elections */

const electionSummary = {
  id: 1,
  title: 'KIUT Digital Club Leadership Election 2026/27',
  term: '2026/27',
  status: 'voting',
  phase: 'voting',
  applications: { open: '2026-11-02T08:00:00', close: '2026-11-14T23:59:00' },
  voting: { open: '2026-11-18T08:00:00', close: '2026-11-24T18:00:00' },
  positions_count: 4,
  can_apply: false,
  can_vote: true,
  has_voted: false,
  eligibility_reason: 'Approved members with an active membership can vote.',
  my_candidacies: [],
}

const electionList: ElectionList = { active: [electionSummary], upcoming: [], past: [] }

function electionDetail(id: number): ElectionDetail | null {
  if (id !== 1) return null
  return {
    ...electionSummary,
    description:
      'Members elect the committee that leads the club through the 2026/27 academic year, setting direction for projects, events and competitions.',
    requires_paid_membership: true,
    positions: [
      {
        id: 1,
        title: 'Chairman',
        subtitle: 'Overall leadership',
        seats: 1,
        description: 'Overall leadership and strategic direction of the club.',
        responsibilities: ['Lead committee meetings', 'Represent the club to the university'],
        my_candidacy: null,
        voted: false,
        candidates: [
          { id: 1, display_name: 'Joseph Mtei', course: 'Computer Science', year: 'Year 3', manifesto: 'More build weeks and a stronger mentorship structure for first-years.', photo_url: null, vote_count: 0, status: 'approved' },
          { id: 2, display_name: 'Halima Nyoni', course: 'Cybersecurity', year: 'Year 2', manifesto: 'A calendar members can plan around, plus open office hours with every technical lead.', photo_url: null, vote_count: 0, status: 'approved' },
        ],
      },
      {
        id: 2,
        title: 'General Secretary',
        subtitle: 'Records and communication',
        seats: 1,
        description: 'Records, communication and coordination of club meetings.',
        responsibilities: ['Publish minutes', 'Maintain club records'],
        my_candidacy: null,
        voted: false,
        candidates: [
          { id: 3, display_name: 'Grace Emmanuel', course: 'Information Technology', year: 'Year 2', manifesto: 'Publish decisions and minutes within 48 hours, every week.', photo_url: null, vote_count: 0, status: 'approved' },
          { id: 4, display_name: 'Amina Juma', course: 'Computer Science', year: 'Year 2', manifesto: 'A single source of truth for sessions, deadlines and club documents.', photo_url: null, vote_count: 0, status: 'approved' },
        ],
      },
      {
        id: 3,
        title: 'Technical Lead — Web',
        subtitle: 'Web workshops',
        seats: 1,
        description: 'Leads web development workshops and reviews member projects.',
        responsibilities: ['Run workshops', 'Review member projects'],
        my_candidacy: null,
        voted: false,
        candidates: [
          { id: 5, display_name: 'Baraka Kimaro', course: 'Software Engineering', year: 'Year 1', manifesto: 'Learn by shipping: one small shipped project every month.', photo_url: null, vote_count: 0, status: 'approved' },
        ],
      },
    ],
  }
}

const electionResults: ElectionResults = {
  election: { id: 1, title: electionSummary.title, status: 'voting' },
  positions: [
    {
      id: 1,
      title: 'Chairman',
      candidates: [
        { id: 1, display_name: 'Joseph Mtei', vote_count: 42, status: 'approved', is_winner: true },
        { id: 2, display_name: 'Halima Nyoni', vote_count: 31, status: 'approved', is_winner: false },
      ],
    },
    {
      id: 2,
      title: 'General Secretary',
      candidates: [
        { id: 3, display_name: 'Grace Emmanuel', vote_count: 38, status: 'approved', is_winner: true },
        { id: 4, display_name: 'Amina Juma', vote_count: 35, status: 'approved', is_winner: false },
      ],
    },
  ],
}

/* ------------------------------------------------------------------ teams */

const teamsData: TeamsData = {
  my_team: {
    id: 1,
    name: demoTeam.name,
    description: demoTeam.tagline,
    rating: demoTeam.rating,
    points: demoTeam.points,
    is_open: true,
    is_suspended: false,
    members_count: demoTeam.members.length,
    leader: demoTeam.leader,
    created_at: '2025-10-04T09:00:00',
  },
  my_membership: { is_leader: false, joined_at: '2026-11-04T10:00:00' },
  my_requests: [],
  leader_requests: [],
  open_teams: demoTeams
    .filter((team) => team.name !== demoTeam.name)
    .map((team) => ({
      id: team.id,
      name: team.name,
      description: 'A student team working on club projects and competitions.',
      rating: team.rating,
      points: team.points,
      is_open: team.status === 'active',
      is_suspended: team.status === 'suspended',
      members_count: team.members,
      leader: team.leader,
      created_at: '2025-10-04T09:00:00',
    })),
}

const teamDetails: TeamDetail[] = demoTeams.map((team) => ({
  id: team.id,
  name: team.name,
  description: 'A student team working on club projects and competitions.',
  rating: team.rating,
  points: team.points,
  is_open: team.status === 'active',
  is_suspended: team.status === 'suspended',
  members_count: team.members,
  leader: team.leader,
  created_at: '2025-10-04T09:00:00',
  is_member: team.name === demoTeam.name,
  is_leader: false,
  members: demoTeam.members.slice(0, team.members).map((member, index) => ({
    member_id: index + 1,
    display_name: member.name,
    course: 'Computer Science',
    year: 'Year 2',
    avatar_url: null,
    is_leader: member.role === 'Team leader',
  })),
  competitions: [{ competition_id: 4, status: 'enrolled' }],
}))

/* ------------------------------------------------------ administrative */

const adminMemberRows: AdminMember[] = demoUsers.map((user) => ({
  user_id: user.id,
  member_id: user.id,
  email: user.email,
  display_name: user.name,
  course: user.course,
  year: user.year,
  student_status: user.status,
  role: user.role,
  is_approved: user.approved,
  is_active: user.active,
  is_super_admin: false,
  member_number: user.memberId,
  avatar_url: null,
  registered_at: `${user.joined}T08:00:00`,
}))

const adminMembers: AdminMemberPage = {
  items: adminMemberRows,
  pagination: { page: 1, per_page: 25, total: adminMemberRows.length, pages: 1 },
}

function adminMemberDetail(id: number): AdminMemberDetail | null {
  const member = adminMemberRows.find((row) => row.user_id === id)
  if (!member) return null
  return {
    ...member,
    membership: { state: 'valid', valid_from: '2026-02-12', valid_until: '2026-12-31' },
    points: { total: 480, rank: 4 },
    counts: { projects: 3, reward_transactions: 6 },
    privacy: { profile_visibility: 'public', discoverable: true },
  }
}

const adminDashboard: AdminDashboard = {
  members: { total: 128, approved: 125, pending_approval: 3, deactivated: 4 },
  events: { upcoming: 2 },
  newsletter: { active_subscribers: 96 },
  activity: { daily_active_users: 34 },
  finance: {
    period_id: 4,
    period_name: 'Q4 2026',
    started_on: '2026-10-01',
    revenue: 420000,
    expenses: 186500,
    balance: 233500,
  },
  recent: {
    news: demoAdminNews.map((item, index) => ({
      id: item.id,
      title: item.title,
      published_at: index === 0 ? '2025-01-01T09:00:00' : null,
    })),
    signups: demoUsers.slice(0, 4).map((user) => ({
      user_id: user.id,
      email: user.email,
      display_name: user.name,
      registered_at: `${user.joined}T08:30:00`,
    })),
  },
}

/* --------------------------------------------------------------- serving */

export type PreviewResult =
  | { ok: true; value: unknown }
  | { ok: false; reason: 'unauthenticated' | 'blocked' | 'missing' }

/** Synthetic records for a member/admin path; never a network request. */
export function servePreview(path: string, method: string, envelope: boolean): PreviewResult {
  const [pathname] = path.split('?')
  const clean = pathname.replace(/\/+$/, '') || '/'

  /* The only answer about the visitor's own identity: there is no session. */
  if (clean === '/me') return { ok: false, reason: 'unauthenticated' }

  /* Nothing in a preview changes club data. */
  if (method !== 'GET') return { ok: false, reason: 'blocked' }

  const ok = (value: unknown): PreviewResult => ({ ok: true, value })
  const segment = (index: number) => clean.split('/').filter(Boolean)[index]
  const numeric = (index: number) => Number(segment(index))

  switch (clean) {
    case '/member/dashboard':
      return ok(dashboard)
    case '/member/profile':
      return ok(profile)
    case '/member/digital-id':
      return ok(digitalId)
    case '/member/membership':
      return ok(membership)
    case '/member/rewards':
      return ok(rewards)
    case '/member/rewards/history':
      return ok(rewardHistory)
    case '/member/projects':
      return ok(projects)
    case '/member/events':
      return ok(events)
    case '/member/sessions/timetable':
      return ok(timetable)
    case '/member/sessions/instructors':
      return ok(instructors)
    case '/member/rankings':
      return ok(rankings)
    case '/member/rankings/points-transactions':
      return ok({ points: demoMember.points, transactions: rewardHistory })
    case '/member/notifications':
      return envelope
        ? ok({
            data: notificationPage.items,
            meta: { unread: notificationPage.unread, pagination: notificationPage.pagination },
          })
        : ok(notificationPage)
    case '/member/quizzes':
      return ok(quizzes)
    case '/member/competitions':
      return ok(competitionList(path.includes('monthly') ? 'monthly' : 'weekly'))
    case '/member/elections':
      return ok(electionList)
    case '/member/teams':
      return ok(teamsData)
    case '/member/follows/followers':
    case '/member/follows/following':
    case '/member/follows/requests':
    case '/member/blocks':
    case '/member/search':
      return ok([])
    case '/admin/dashboard':
      return ok(adminDashboard)
    case '/admin/members':
      return envelope ? ok({ data: adminMembers.items, meta: { pagination: adminMembers.pagination } }) : ok(adminMembers)
  }

  const parts = clean.split('/').filter(Boolean)

  /* /member/notifications/:id */
  if (parts[0] === 'member' && parts[1] === 'notifications' && parts[2]) {
    const item = notifications.find((notification) => notification.id === Number(parts[2]))
    return item ? ok(item) : { ok: false, reason: 'missing' }
  }

  /* /member/projects/:id */
  if (parts[0] === 'member' && parts[1] === 'projects' && parts[2]) {
    const project = projects.find((entry) => entry.id === numeric(2))
    return project ? ok(project) : { ok: false, reason: 'missing' }
  }

  /* /member/quizzes/:id and /member/quizzes/:id/leaderboard */
  if (parts[0] === 'member' && parts[1] === 'quizzes' && parts[2]) {
    if (parts[3] === 'leaderboard') return ok(quizLeaderboard(numeric(2)))
    const detail = quizDetail(numeric(2))
    return detail ? ok(detail) : { ok: false, reason: 'missing' }
  }

  /* /member/competitions/:id and /member/competitions/:id/leaderboard */
  if (parts[0] === 'member' && parts[1] === 'competitions' && parts[2]) {
    if (parts[3] === 'leaderboard') return ok(competitionLeaderboard)
    const detail = competitionDetail(numeric(2))
    return detail ? ok(detail) : { ok: false, reason: 'missing' }
  }

  /* /member/elections/:id and /member/elections/:id/results */
  if (parts[0] === 'member' && parts[1] === 'elections' && parts[2]) {
    if (parts[3] === 'results') return ok(electionResults)
    const detail = electionDetail(numeric(2))
    return detail ? ok(detail) : { ok: false, reason: 'missing' }
  }

  /* /member/teams/:id */
  if (parts[0] === 'member' && parts[1] === 'teams' && parts[2]) {
    const team = teamDetails.find((entry) => entry.id === numeric(2))
    return team ? ok(team) : { ok: false, reason: 'missing' }
  }

  /* /admin/members/:id */
  if (parts[0] === 'admin' && parts[1] === 'members' && parts[2]) {
    const member = adminMemberDetail(numeric(2))
    return member ? ok(member) : { ok: false, reason: 'missing' }
  }

  return { ok: false, reason: 'missing' }
}

export const PREVIEW_BLOCKED_MESSAGE =
  'This action needs the live club database, so it is turned off in the demonstration preview.'

export const PREVIEW_MISSING_MESSAGE = 'This record is not part of the demonstration data.'
