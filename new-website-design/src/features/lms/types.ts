/**
 * Learning management domain types.
 *
 * The demo store is the single source of truth for the prototype: courses,
 * curriculum, assessments, practical work, certificates, achievements and the
 * point ledger all reference each other by stable string ids. Real users are
 * never represented here; the data is fictional and browser-local.
 */

export type AccessKind = 'free' | 'partial' | 'premium' | 'cert-restricted'
export type CourseStatus = 'draft' | 'published' | 'archived'
export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced'
export type CertificateAccess = 'free' | 'premium' | 'none'

export type LessonKind = 'reading' | 'video' | 'interactive' | 'code'

export type LmsResource = {
  label: string
  kind: 'Article' | 'Documentation' | 'Video' | 'Download' | 'Practice'
  url: string
}

export type KnowledgeCheck = {
  prompt: string
  options: string[]
  answer: number
  explanation: string
}

export type LmsLesson = {
  id: string
  moduleId: string
  title: string
  kind: LessonKind
  minutes: number
  notes: string[]
  resources: LmsResource[]
  knowledgeCheck?: KnowledgeCheck
}

export type LmsModule = {
  id: string
  courseId: string
  title: string
  summary: string
  lessons: LmsLesson[]
}

export type QuestionType = 'single' | 'multi' | 'boolean' | 'short'

export type Question = {
  id: string
  type: QuestionType
  prompt: string
  options?: string[]
  /** Index (single), indexes (multi), boolean, or accepted short answers. */
  answer: number | number[] | boolean | string[]
  explanation: string
}

export type AssessmentKind = 'module' | 'final'

export type Assessment = {
  id: string
  courseId: string
  moduleId?: string
  title: string
  kind: AssessmentKind
  passMark: number
  questions: Question[]
  timeLimitMin: number
  attemptLimit: number
  retakeDelayHours: number
  requiredForCertificate: boolean
  /** Module that must be complete before the assessment unlocks. */
  afterModuleId?: string
}

export type RubricCriterion = { label: string; points: number }

export type PracticalTask = {
  id: string
  courseId: string
  title: string
  brief: string
  objectives: string[]
  deliverables: string
  acceptedFiles: string
  rubric: RubricCriterion[]
  passMark: number
  requiredForCertificate: boolean
  afterModuleId?: string
}

export type Course = {
  id: string
  title: string
  summary: string
  description: string
  category: string
  difficulty: Difficulty
  hours: number
  access: AccessKind
  /** Share of modules that stay free on partially free courses. */
  freeModules?: number
  certificate: CertificateAccess
  status: CourseStatus
  version: string
  outcomes: string[]
  prerequisites: string[]
  modules: LmsModule[]
  assessments: Assessment[]
  practical?: PracticalTask
  updatedAt: string
  owner: string
}

export type Enrollment = {
  memberId: string
  courseId: string
  enrolledAt: string
  completedLessonIds: string[]
  completedModuleIds: string[]
  completedAt?: string
}

export type AttemptAnswers = Record<string, number | number[] | boolean | string>

export type AssessmentAttempt = {
  id: string
  memberId: string
  courseId: string
  assessmentId: string
  startedAt: string
  submittedAt: string
  score: number
  passed: boolean
  answers: AttemptAnswers
}

export type SubmissionState =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'changes_requested'
  | 'passed'
  | 'failed'

export type PracticalSubmission = {
  id: string
  memberId: string
  courseId: string
  practicalId: string
  submittedAt: string
  state: SubmissionState
  content: string
  fileName?: string
  rubricScores?: Record<string, number>
  grade?: number
  reviewer?: string
  feedback?: string
}

export type Certificate = {
  id: string
  memberId: string
  memberName: string
  courseId: string
  courseTitle: string
  courseVersion: string
  issuedAt: string
  status: 'valid' | 'revoked'
  revokedAt?: string
  revokedReason?: string
  revokedBy?: string
  verificationCode: string
}

export type AchievementGroup =
  | 'Getting started'
  | 'Course completion'
  | 'Certification'
  | 'Assessment performance'
  | 'Practical work'
  | 'Consistency'
  | 'Challenges'
  | 'Projects'
  | 'Community'
  | 'Advanced milestones'

export type AchievementMetric =
  | 'courses'
  | 'certificates'
  | 'points'
  | 'practicals'
  | 'quizzes'
  | 'streak'
  | 'perfect'
  | 'competitions'
  | 'projects'

export type Achievement = {
  id: string
  name: string
  description: string
  group: AchievementGroup
  tier: 'bronze' | 'silver' | 'gold'
  points: number
  metric: AchievementMetric
  threshold: number
  title?: string
  active: boolean
}

export type MemberAchievement = {
  memberId: string
  achievementId: string
  unlockedAt: string
}

export type PointTransaction = {
  id: string
  memberId: string
  amount: number
  reason: string
  kind: 'course' | 'certificate' | 'practical' | 'challenge' | 'project' | 'competition' | 'achievement' | 'adjustment'
  sourceId: string
  createdAt: string
  reversedBy?: string
}

export type LearningPath = {
  id: string
  title: string
  summary: string
  level: Difficulty
  hours: number
  courseIds: string[]
}

export type LmsMember = {
  id: string
  name: string
  email: string
  plan: 'free' | 'premium'
  profileVisibility: 'public' | 'private'
  streak: number
  joinedAt: string
  headline: string
}

export type LmsSession = {
  id: string
  title: string
  topic: string
  date: string
  time: string
  location: string
  instructor: string
  seats: number
  registered: number
  courseId?: string
  attendedBy: string[]
}

export type LmsWarmup = {
  id: string
  title: string
  courseId: string
  difficulty: Difficulty
  questions: number
  points: number
  minutes: number
  completedBy: string[]
}

export type LmsNotification = {
  id: string
  memberId: string
  title: string
  body: string
  at: string
  read: boolean
  tone: 'info' | 'success' | 'warning'
}

export type AuditEvent = {
  id: string
  at: string
  actor: string
  action: string
  detail: string
}

export type LmsState = {
  version: 2
  /** Which demo learner the console is inspecting without a real session. */
  activeLearnerId: string
  courses: Course[]
  enrollments: Enrollment[]
  attempts: AssessmentAttempt[]
  submissions: PracticalSubmission[]
  certificates: Certificate[]
  achievements: Achievement[]
  unlocks: MemberAchievement[]
  ledger: PointTransaction[]
  paths: LearningPath[]
  members: LmsMember[]
  sessions: LmsSession[]
  warmups: LmsWarmup[]
  notifications: LmsNotification[]
  audit: AuditEvent[]
}
