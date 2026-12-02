/**
 * Browser-local LMS state.
 *
 * The prototype must work with the Flask API offline, so the seeded demo state
 * lives here and is persisted under one isolated key. Nothing in this module
 * talks to the network, writes a real session or represents a simulated record
 * as genuine.
 */

import { useSyncExternalStore } from 'react'
import { demoLmsSeed } from './seed'
import type {
  Achievement,
  Assessment,
  AssessmentAttempt,
  Certificate,
  Course,
  Difficulty,
  Enrollment,
  LmsLesson,
  LmsMember,
  LmsState,
  PointTransaction,
  PracticalSubmission,
  Question,
} from './types'

const STORAGE_KEY = 'kiut-lms-demo-v2'

/* ------------------------------------------------------------------ storage */

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function load(): LmsState {
  if (typeof window === 'undefined') return clone(demoLmsSeed)
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return clone(demoLmsSeed)
    const parsed = JSON.parse(raw) as LmsState
    if (!parsed || parsed.version !== 2 || !Array.isArray(parsed.courses)) return clone(demoLmsSeed)
    return parsed
  } catch {
    return clone(demoLmsSeed)
  }
}

let state: LmsState = load()
const listeners = new Set<() => void>()

function persist(next: LmsState) {
  state = next
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    /* A full or unavailable storage must not break the demo. */
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useLms(): LmsState {
  return useSyncExternalStore(subscribe, () => state, () => demoLmsSeed)
}

export function getLmsState() {
  return state
}

export function resetDemoState() {
  persist(clone(demoLmsSeed))
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* ignore */
  }
  persist(clone(demoLmsSeed))
}

/* ------------------------------------------------------------------ helpers */

const now = () => new Date().toISOString()
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

export function learnerForName(name?: string | null): LmsMember {
  if (name) {
    const match = state.members.find((member) => member.name === name)
    if (match) return match
  }
  return state.members.find((member) => member.id === state.activeLearnerId) ?? state.members[0]
}

export function memberById(id: string): LmsMember | undefined {
  return state.members.find((member) => member.id === id)
}

export function courseById(id?: string): Course | undefined {
  return state.courses.find((course) => course.id === id)
}

export function enrollmentFor(memberId: string, courseId: string): Enrollment | undefined {
  return state.enrollments.find((enrollment) => enrollment.memberId === memberId && enrollment.courseId === courseId)
}

export function totalLessons(course: Course): number {
  return course.modules.reduce((total, module) => total + module.lessons.length, 0)
}

export function courseProgress(course: Course, enrollment?: Enrollment): number {
  if (!enrollment) return 0
  const total = totalLessons(course)
  if (!total) return 0
  return Math.min(100, Math.round((enrollment.completedLessonIds.length / total) * 100))
}

export function moduleComplete(enrollment: Enrollment | undefined, moduleId: string): boolean {
  return Boolean(enrollment?.completedModuleIds.includes(moduleId))
}

export function pointsFor(memberId: string): number {
  return state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((total, entry) => total + entry.amount, 0)
}

export function rankingFor(memberId: string) {
  const totals = state.members
    .map((member) => ({ member, points: pointsFor(member.id) }))
    .sort((a, b) => b.points - a.points)
  const index = totals.findIndex((entry) => entry.member.id === memberId)
  return { rank: index + 1, total: totals.length, points: totals[index]?.points ?? 0 }
}

export function leaderboard() {
  return state.members
    .map((member) => ({ member, points: pointsFor(member.id) }))
    .sort((a, b) => b.points - a.points)
}

export function validCertificates(memberId: string) {
  return state.certificates.filter((certificate) => certificate.memberId === memberId && certificate.status === 'valid')
}

export function memberAchievements(memberId: string) {
  const unlocked = state.unlocks.filter((unlock) => unlock.memberId === memberId)
  return state.achievements
    .map((achievement) => ({
      achievement,
      unlockedAt: unlocked.find((unlock) => unlock.achievementId === achievement.id)?.unlockedAt,
    }))
    .sort((a, b) => Number(Boolean(b.unlockedAt)) - Number(Boolean(a.unlockedAt)))
}

export function attemptsFor(memberId: string, assessmentId: string): AssessmentAttempt[] {
  return state.attempts
    .filter((attempt) => attempt.memberId === memberId && attempt.assessmentId === assessmentId)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
}

export function submissionFor(memberId: string, practicalId: string): PracticalSubmission | undefined {
  return state.submissions
    .filter((submission) => submission.memberId === memberId && submission.practicalId === practicalId)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0]
}

export function courseAttempts(memberId: string, courseId: string) {
  return state.attempts.filter((attempt) => attempt.memberId === memberId && attempt.courseId === courseId)
}

export type AccessState = { allowed: boolean; reason?: string; premium: boolean }

/** Content access: plan plus the course's own configuration. */
export function lessonAccess(course: Course, moduleIndex: number, member: LmsMember): AccessState {
  const premium = member.plan === 'premium'
  if (course.access === 'premium' && !premium) {
    return { allowed: false, reason: 'This course is Premium-only. Switch to a Premium demo learner to open it.', premium }
  }
  if (course.access === 'partial' && !premium && moduleIndex >= (course.freeModules ?? 2)) {
    return {
      allowed: false,
      reason: `The first ${course.freeModules ?? 2} modules are free. The rest of this course needs verified Premium access.`,
      premium,
    }
  }
  return { allowed: true, premium }
}

export function moduleLocked(course: Course, enrollment: Enrollment | undefined, moduleIndex: number, member: LmsMember): AccessState {
  const access = lessonAccess(course, moduleIndex, member)
  if (!access.allowed) return access
  if (moduleIndex === 0) return access
  const previous = course.modules[moduleIndex - 1]
  if (!moduleComplete(enrollment, previous.id)) {
    return { ...access, allowed: false, reason: `Complete “${previous.title}” to unlock this module.` }
  }
  return access
}

export function assessmentState(course: Course, assessment: Assessment, member: LmsMember, enrollment?: Enrollment) {
  const moduleIndex = course.modules.findIndex((module) => module.id === assessment.afterModuleId)
  const access = lessonAccess(course, Math.max(0, moduleIndex), member)
  const done = assessment.kind === 'final'
    ? course.modules.every((module) => moduleComplete(enrollment, module.id))
    : assessment.afterModuleId
      ? moduleComplete(enrollment, assessment.afterModuleId)
      : false
  const attempts = attemptsFor(member.id, assessment.id)
  const passed = attempts.some((attempt) => attempt.passed)
  return {
    allowed: access.allowed && done,
    reason: !access.allowed ? access.reason : !done ? 'Finish the modules above this assessment to unlock it.' : undefined,
    attempts,
    passed,
    remaining: Math.max(0, assessment.attemptLimit - attempts.length),
  }
}

export function certificateEligibility(course: Course, member: LmsMember) {
  const enrollment = enrollmentFor(member.id, course.id)
  const final = course.assessments.find((assessment) => assessment.kind === 'final')
  const finalPassed = final ? attemptsFor(member.id, final.id).some((attempt) => attempt.passed) : true
  const practical = submissionFor(member.id, `${course.id}-practical`)
  const practicalPassed = !course.practical || practical?.state === 'passed'
  const lessonsDone = Boolean(enrollment && enrollment.completedLessonIds.length >= totalLessons(course))
  const premiumOk = course.certificate !== 'premium' || member.plan === 'premium'
  const existing = state.certificates.find(
    (certificate) => certificate.memberId === member.id && certificate.courseId === course.id && certificate.status === 'valid',
  )
  return {
    eligible: lessonsDone && finalPassed && practicalPassed && premiumOk && course.certificate !== 'none',
    lessonsDone,
    finalPassed,
    practicalPassed,
    premiumOk,
    certificate: existing,
  }
}

/* ------------------------------------------------------------------- awards */

function addLedger(next: LmsState, entry: Omit<PointTransaction, 'id' | 'createdAt'>) {
  if (next.ledger.some((existing) => existing.sourceId === entry.sourceId && existing.memberId === entry.memberId)) return
  next.ledger.push({ ...entry, id: uid('pt'), createdAt: now() })
}

function verifiedPoints(next: LmsState, memberId: string) {
  return next.ledger
    .filter((entry) => entry.memberId === memberId && entry.kind !== 'achievement')
    .reduce((total, entry) => total + entry.amount, 0)
}

function metricValue(next: LmsState, memberId: string, achievement: Achievement): number {
  const member = next.members.find((entry) => entry.id === memberId)
  switch (achievement.metric) {
    case 'courses':
      return next.enrollments.filter((enrollment) => enrollment.memberId === memberId && enrollment.completedAt).length
    case 'certificates':
      return next.certificates.filter((certificate) => certificate.memberId === memberId && certificate.status === 'valid').length
    case 'practicals':
      return next.submissions.filter((submission) => submission.memberId === memberId && submission.state === 'passed').length
    case 'quizzes':
      return next.warmups.filter((warmup) => warmup.completedBy.includes(memberId)).length
    case 'perfect':
      return next.attempts.filter((attempt) => attempt.memberId === memberId && attempt.score === 100).length
    case 'streak':
      return member?.streak ?? 0
    case 'competitions':
      return memberId === 'm1' || memberId === 'm2' ? 3 : memberId === 'm3' ? 1 : 0
    case 'projects':
      return memberId === 'm1' || memberId === 'm2' ? 2 : memberId === 'm4' ? 1 : 0
    case 'points':
      return verifiedPoints(next, memberId)
    default:
      return 0
  }
}

function awardAchievements(next: LmsState, memberId: string) {
  next.achievements.forEach((achievement) => {
    if (!achievement.active) return
    if (next.unlocks.some((unlock) => unlock.memberId === memberId && unlock.achievementId === achievement.id)) return
    if (metricValue(next, memberId, achievement) < achievement.threshold) return
    next.unlocks.push({ memberId, achievementId: achievement.id, unlockedAt: now() })
    addLedger(next, {
      memberId,
      amount: achievement.points,
      reason: `Achievement unlocked: ${achievement.name}`,
      kind: 'achievement',
      sourceId: `achievement:${achievement.id}:${memberId}`,
    })
    next.notifications.unshift({
      id: uid('n'),
      memberId,
      title: `Achievement unlocked: ${achievement.name}`,
      body: `${achievement.description} +${achievement.points} demo points.`,
      at: now(),
      read: false,
      tone: 'success',
    })
  })
}

function maybeIssueCertificate(next: LmsState, memberId: string, courseId: string) {
  const member = next.members.find((entry) => entry.id === memberId)
  const course = next.courses.find((entry) => entry.id === courseId)
  if (!member || !course || course.certificate === 'none') return
  if (next.certificates.some((certificate) => certificate.memberId === memberId && certificate.courseId === courseId && certificate.status === 'valid')) return
  if (course.certificate === 'premium' && member.plan !== 'premium') return

  const enrollment = next.enrollments.find((entry) => entry.memberId === memberId && entry.courseId === courseId)
  const total = course.modules.reduce((sum, module) => sum + module.lessons.length, 0)
  const lessonsDone = Boolean(enrollment && enrollment.completedLessonIds.length >= total)
  const final = course.assessments.find((assessment) => assessment.kind === 'final')
  const finalPassed = !final || next.attempts.some((attempt) => attempt.memberId === memberId && attempt.assessmentId === final.id && attempt.passed)
  const practicalPassed =
    !course.practical ||
    next.submissions.some(
      (submission) => submission.memberId === memberId && submission.practicalId === course.practical?.id && submission.state === 'passed',
    )
  if (!lessonsDone || !finalPassed || !practicalPassed) return

  const number = 2000 + next.certificates.length + 1
  const certificate: Certificate = {
    id: `KIUT-DC-DEMO-2026-${String(number).padStart(4, '0')}`,
    memberId,
    memberName: member.name,
    courseId,
    courseTitle: course.title,
    courseVersion: course.version,
    issuedAt: now(),
    status: 'valid',
    verificationCode: `dc-${courseId.slice(0, 3)}-${String(number).padStart(4, '0')}`,
  }
  next.certificates.unshift(certificate)
  addLedger(next, {
    memberId,
    amount: 120,
    reason: `Certificate issued: ${course.title}`,
    kind: 'certificate',
    sourceId: `certificate:${certificate.id}`,
  })
  next.notifications.unshift({
    id: uid('n'),
    memberId,
    title: 'Demo certificate ready',
    body: `${course.title} — DEMO, NOT A REAL CERTIFICATE. Open it to see the verification page.`,
    at: now(),
    read: false,
    tone: 'success',
  })
  awardAchievements(next, memberId)
}

function touch(next: LmsState, action: string, detail: string, actor = 'Demo learner') {
  next.audit.unshift({ id: uid('aud'), at: now(), actor, action, detail })
}

/* ------------------------------------------------------------------ actions */

export const lmsActions = {
  setActiveLearner(memberId: string) {
    const next = clone(state)
    if (!next.members.some((member) => member.id === memberId)) return
    next.activeLearnerId = memberId
    persist(next)
  },

  setLearnerVisibility(memberId: string, visibility: 'public' | 'private') {
    const next = clone(state)
    const member = next.members.find((entry) => entry.id === memberId)
    if (!member) return
    member.profileVisibility = visibility
    touch(next, 'Profile visibility changed', `${member.name} set learning profile visibility to ${visibility}.`)
    persist(next)
  },

  enroll(memberId: string, courseId: string) {
    const next = clone(state)
    const member = next.members.find((entry) => entry.id === memberId)
    const course = next.courses.find((entry) => entry.id === courseId)
    if (!member || !course) return { ok: false, message: 'Course not found.' }
    if (next.enrollments.some((entry) => entry.memberId === memberId && entry.courseId === courseId)) {
      return { ok: true, message: 'You are already enrolled.' }
    }
    if (course.access === 'premium' && member.plan !== 'premium') {
      return { ok: false, message: 'This course is Premium-only. Switch to the Premium demo learner to enrol.' }
    }
    next.enrollments.push({
      memberId,
      courseId,
      enrolledAt: now(),
      completedLessonIds: [],
      completedModuleIds: [],
    })
    touch(next, 'Course enrollment', `${member.name} enrolled in ${course.title}.`)
    awardAchievements(next, memberId)
    persist(next)
    return { ok: true, message: `Enrolled in ${course.title}.` }
  },

  completeLesson(memberId: string, courseId: string, lessonId: string) {
    const next = clone(state)
    const course = next.courses.find((entry) => entry.id === courseId)
    const enrollment = next.enrollments.find((entry) => entry.memberId === memberId && entry.courseId === courseId)
    if (!course || !enrollment) return { ok: false, message: 'Enrol in the course first.' }
    if (enrollment.completedLessonIds.includes(lessonId)) return { ok: true, message: 'Lesson already complete.' }
    enrollment.completedLessonIds.push(lessonId)
    const modulesDone = course.modules
      .filter((module) => module.lessons.every((lesson) => enrollment.completedLessonIds.includes(lesson.id)))
      .map((module) => module.id)
    enrollment.completedModuleIds = modulesDone
    const total = course.modules.reduce((sum, module) => sum + module.lessons.length, 0)
    if (enrollment.completedLessonIds.length >= total) {
      enrollment.completedAt = enrollment.completedAt ?? now()
      addLedger(next, {
        memberId,
        amount: 80,
        reason: `Course completed: ${course.title}`,
        kind: 'course',
        sourceId: `completion:${memberId}:${courseId}`,
      })
      next.notifications.unshift({
        id: uid('n'),
        memberId,
        title: 'Course content complete',
        body: `${course.title}: finish the final assessment to unlock the demo certificate.`,
        at: now(),
        read: false,
        tone: 'info',
      })
    }
    awardAchievements(next, memberId)
    persist(next)
    return { ok: true, message: 'Lesson marked complete.' }
  },

  submitAttempt(memberId: string, courseId: string, assessmentId: string, answers: Record<string, number | number[] | boolean | string>) {
    const next = clone(state)
    const course = next.courses.find((entry) => entry.id === courseId)
    const assessment = course?.assessments.find((entry) => entry.id === assessmentId)
    if (!course || !assessment) return { ok: false, message: 'Assessment not found.' }

    const previous = next.attempts.filter((attempt) => attempt.memberId === memberId && attempt.assessmentId === assessmentId)
    if (previous.length >= assessment.attemptLimit) {
      return { ok: false, message: `No attempts left. This assessment allows ${assessment.attemptLimit}.` }
    }

    const correct = assessment.questions.filter((question) => isCorrect(question, answers[question.id]))
    const score = Math.round((correct.length / assessment.questions.length) * 100)
    const passed = score >= assessment.passMark
    const attempt: AssessmentAttempt = {
      id: uid('att'),
      memberId,
      courseId,
      assessmentId,
      startedAt: now(),
      submittedAt: now(),
      score,
      passed,
      answers,
    }
    next.attempts.unshift(attempt)

    if (passed) {
      addLedger(next, {
        memberId,
        amount: assessment.kind === 'final' ? 100 : 30,
        reason: `${assessment.kind === 'final' ? 'Final assessment passed' : 'Module check passed'}: ${course.title}`,
        kind: 'challenge',
        sourceId: `assessment:${assessment.id}:${memberId}`,
      })
      if (score === 100) {
        addLedger(next, {
          memberId,
          amount: 25,
          reason: `Perfect score: ${assessment.title}`,
          kind: 'challenge',
          sourceId: `perfect:${assessment.id}:${memberId}`,
        })
      }
      maybeIssueCertificate(next, memberId, courseId)
    }
    awardAchievements(next, memberId)
    persist(next)
    return { ok: true, message: passed ? 'Passed.' : 'Not passed yet.', score, passed, attempt }
  },

  submitPractical(memberId: string, courseId: string, practicalId: string, content: string, fileName?: string) {
    const next = clone(state)
    const course = next.courses.find((entry) => entry.id === courseId)
    if (!course) return { ok: false, message: 'Course not found.' }
    const submission: PracticalSubmission = {
      id: uid('sub'),
      memberId,
      courseId,
      practicalId,
      submittedAt: now(),
      state: 'under_review',
      content,
      fileName,
    }
    next.submissions.unshift(submission)
    next.notifications.unshift({
      id: uid('n'),
      memberId,
      title: 'Practical submitted',
      body: `${course.practical?.title ?? 'Practical task'} is under review by a demo reviewer.`,
      at: now(),
      read: false,
      tone: 'info',
    })
    touch(next, 'Practical submitted', `${course.practical?.title ?? 'Practical'} submitted for demo review.`)
    persist(next)
    return { ok: true, message: 'Submitted. A demo reviewer will grade it.', submission }
  },

  gradeSubmission(id: string, result: 'passed' | 'changes_requested' | 'failed', scores: Record<string, number>, feedback: string) {
    const next = clone(state)
    const submission = next.submissions.find((entry) => entry.id === id)
    if (!submission) return { ok: false, message: 'Submission not found.' }
    const course = next.courses.find((entry) => entry.id === submission.courseId)
    const task = course?.practical
    const total = task ? task.rubric.reduce((sum, criterion) => sum + criterion.points, 0) : 100
    const awarded = Object.values(scores).reduce((sum, value) => sum + value, 0)
    const grade = Math.round((awarded / total) * 100)
    submission.state = result
    submission.rubricScores = scores
    submission.grade = grade
    submission.feedback = feedback
    submission.reviewer = 'Daniel Mushi (demo reviewer)'
    if (result === 'passed') {
      addLedger(next, {
        memberId: submission.memberId,
        amount: 60,
        reason: `Practical passed: ${task?.title ?? submission.practicalId}`,
        kind: 'practical',
        sourceId: `practical:${submission.id}`,
      })
      maybeIssueCertificate(next, submission.memberId, submission.courseId)
    }
    next.notifications.unshift({
      id: uid('n'),
      memberId: submission.memberId,
      title: result === 'passed' ? 'Practical passed' : result === 'failed' ? 'Practical not passed' : 'Changes requested',
      body: feedback || 'Open the practical task to read the review.',
      at: now(),
      read: false,
      tone: result === 'passed' ? 'success' : 'warning',
    })
    touch(next, 'Practical graded', `${task?.title ?? 'Practical'} graded as ${result} (${grade}%).`, 'Daniel Mushi (demo administrator)')
    awardAchievements(next, submission.memberId)
    persist(next)
    return { ok: true, message: 'Grading saved.', grade }
  },

  revokeCertificate(id: string, reason: string) {
    const next = clone(state)
    const certificate = next.certificates.find((entry) => entry.id === id)
    if (!certificate || !reason.trim()) return { ok: false, message: 'A reason is required.' }
    certificate.status = 'revoked'
    certificate.revokedAt = now()
    certificate.revokedReason = reason.trim()
    certificate.revokedBy = 'Daniel Mushi (demo administrator)'
    addLedger(next, {
      memberId: certificate.memberId,
      amount: -120,
      reason: `Certificate revoked: ${certificate.courseTitle}`,
      kind: 'adjustment',
      sourceId: `revocation:${certificate.id}`,
    })
    next.notifications.unshift({
      id: uid('n'),
      memberId: certificate.memberId,
      title: 'Demo certificate revoked',
      body: reason.trim(),
      at: now(),
      read: false,
      tone: 'warning',
    })
    touch(next, 'Certificate revoked', `${certificate.id} revoked: ${reason.trim()}`, 'Daniel Mushi (demo administrator)')
    persist(next)
    return { ok: true, message: 'Certificate revoked with reason.' }
  },

  adjustPoints(memberId: string, amount: number, reason: string) {
    if (!reason.trim() || !Number.isFinite(amount) || amount === 0) {
      return { ok: false, message: 'Enter a non-zero amount and a reason.' }
    }
    const next = clone(state)
    addLedger(next, {
      memberId,
      amount,
      reason: reason.trim(),
      kind: 'adjustment',
      sourceId: uid('adjustment'),
    })
    touch(next, 'Points adjusted', `${amount > 0 ? '+' : ''}${amount} demo points: ${reason.trim()}`, 'Daniel Mushi (demo administrator)')
    const member = next.members.find((entry) => entry.id === memberId)
    if (member) {
      next.notifications.unshift({
        id: uid('n'),
        memberId,
        title: 'Demo points adjusted',
        body: `${amount > 0 ? '+' : ''}${amount} points — ${reason.trim()}`,
        at: now(),
        read: false,
        tone: 'info',
      })
    }
    persist(next)
    return { ok: true, message: 'Adjustment recorded in the ledger.' }
  },

  saveCourse(course: Course) {
    const next = clone(state)
    const index = next.courses.findIndex((entry) => entry.id === course.id)
    if (index === -1) next.courses.unshift(course)
    else next.courses[index] = course
    touch(next, index === -1 ? 'Course created' : 'Course updated', `${course.title} (${course.status}).`, 'Daniel Mushi (demo administrator)')
    persist(next)
    return { ok: true, message: 'Course saved.' }
  },

  createCourse(input: { title: string; category: string; difficulty: Difficulty; access: Course['access']; summary: string }) {
    const id = `course-${Date.now().toString(36)}`
    const course: Course = {
      id,
      title: input.title.trim(),
      summary: input.summary.trim() || 'A new demo course.',
      description: input.summary.trim() || 'A new demo course created in the administrator console.',
      category: input.category,
      difficulty: input.difficulty,
      hours: 2,
      access: input.access,
      freeModules: input.access === 'partial' ? 1 : undefined,
      certificate: input.access === 'free' ? 'free' : 'premium',
      status: 'draft',
      version: '0.1',
      outcomes: ['Describe what this course will teach.'],
      prerequisites: [],
      modules: [],
      assessments: [],
      updatedAt: now(),
      owner: 'KIUT Digital Club (demo curriculum)',
    }
    const next = clone(state)
    next.courses.unshift(course)
    touch(next, 'Course created', `${course.title} created as a draft.`, 'Daniel Mushi (demo administrator)')
    persist(next)
    return { ok: true, id, message: 'Draft course created.' }
  },

  setCourseStatus(courseId: string, status: Course['status']) {
    const next = clone(state)
    const course = next.courses.find((entry) => entry.id === courseId)
    if (!course) return { ok: false, message: 'Course not found.' }
    if (status === 'published' && course.modules.length === 0) {
      return { ok: false, message: 'Add at least one module before publishing.' }
    }
    course.status = status
    course.updatedAt = now()
    touch(next, `Course ${status}`, `${course.title} marked ${status}.`, 'Daniel Mushi (demo administrator)')
    persist(next)
    return { ok: true, message: `Course ${status}.` }
  },

  addModule(courseId: string, title: string) {
    const next = clone(state)
    const course = next.courses.find((entry) => entry.id === courseId)
    if (!course || !title.trim()) return { ok: false, message: 'A module title is required.' }
    const moduleId = `${course.id}-m${course.modules.length + 1}`
    course.modules.push({ id: moduleId, courseId, title: title.trim(), summary: 'New demo module.', lessons: [] })
    course.updatedAt = now()
    touch(next, 'Module added', `${title.trim()} added to ${course.title}.`, 'Daniel Mushi (demo administrator)')
    persist(next)
    return { ok: true, message: 'Module added.', moduleId }
  },

  addLesson(courseId: string, moduleId: string, title: string) {
    const next = clone(state)
    const course = next.courses.find((entry) => entry.id === courseId)
    const module = course?.modules.find((entry) => entry.id === moduleId)
    if (!course || !module || !title.trim()) return { ok: false, message: 'A lesson title is required.' }
    const lesson: LmsLesson = {
      id: `${moduleId}-l${module.lessons.length + 1}`,
      moduleId,
      title: title.trim(),
      kind: 'reading',
      minutes: 10,
      notes: ['New demo lesson. Replace this note with the lesson content.'],
      resources: [],
    }
    module.lessons.push(lesson)
    course.updatedAt = now()
    touch(next, 'Lesson added', `${title.trim()} added to ${module.title}.`, 'Daniel Mushi (demo administrator)')
    persist(next)
    return { ok: true, message: 'Lesson added.' }
  },

  saveAssessment(courseId: string, assessment: Assessment) {
    const next = clone(state)
    const course = next.courses.find((entry) => entry.id === courseId)
    if (!course) return { ok: false, message: 'Course not found.' }
    const index = course.assessments.findIndex((entry) => entry.id === assessment.id)
    if (index === -1) course.assessments.push(assessment)
    else course.assessments[index] = assessment
    course.updatedAt = now()
    touch(next, 'Assessment saved', `${assessment.title} saved for ${course.title}.`, 'Daniel Mushi (demo administrator)')
    persist(next)
    return { ok: true, message: 'Assessment saved.' }
  },

  createAssessment(courseId: string, title: string, questions: Question[]) {
    const next = clone(state)
    const course = next.courses.find((entry) => entry.id === courseId)
    if (!course || !title.trim()) return { ok: false, message: 'A title is required.' }
    const assessment: Assessment = {
      id: `${course.id}-assessment-${course.assessments.length + 1}`,
      courseId,
      title: title.trim(),
      kind: 'module',
      passMark: 60,
      questions,
      timeLimitMin: 15,
      attemptLimit: 3,
      retakeDelayHours: 12,
      requiredForCertificate: false,
    }
    course.assessments.push(assessment)
    touch(next, 'Assessment created', `${title.trim()} added to ${course.title}.`, 'Daniel Mushi (demo administrator)')
    persist(next)
    return { ok: true, message: 'Assessment created.' }
  },

  registerSession(sessionId: string, memberId: string) {
    const next = clone(state)
    const session = next.sessions.find((entry) => entry.id === sessionId)
    if (!session) return { ok: false, message: 'Session not found.' }
    if (!session.attendedBy.includes(memberId)) session.attendedBy.push(memberId)
    if (session.registered < session.seats) session.registered += 1
    persist(next)
    return { ok: true, message: 'Registered for the demo session.' }
  },

  completeWarmup(warmupId: string, memberId: string) {
    const next = clone(state)
    const warmup = next.warmups.find((entry) => entry.id === warmupId)
    if (!warmup) return { ok: false, message: 'Warmup not found.' }
    if (!warmup.completedBy.includes(memberId)) {
      warmup.completedBy.push(memberId)
      addLedger(next, {
        memberId,
        amount: warmup.points,
        reason: `Warmup completed: ${warmup.title}`,
        kind: 'challenge',
        sourceId: `warmup:${warmup.id}:${memberId}`,
      })
      awardAchievements(next, memberId)
    }
    persist(next)
    return { ok: true, message: 'Warmup completed. Points recorded once.' }
  },

  markNotificationsRead(memberId: string) {
    const next = clone(state)
    next.notifications = next.notifications.map((notification) =>
      notification.memberId === memberId ? { ...notification, read: true } : notification,
    )
    persist(next)
  },

  completePathCourse(memberId: string, courseId: string) {
    void memberId
    void courseId
  },
}

function isCorrect(question: Question, answer: number | number[] | boolean | string | undefined): boolean {
  if (answer === undefined) return false
  if (question.type === 'single') return answer === question.answer
  if (question.type === 'boolean') return Boolean(answer) === question.answer
  if (question.type === 'multi') {
    const given = Array.isArray(answer) ? [...answer].sort() : []
    const expected = Array.isArray(question.answer) ? [...question.answer].sort() : []
    return given.length === expected.length && given.every((value, index) => value === expected[index])
  }
  const accepted = Array.isArray(question.answer) ? question.answer : []
  return accepted.some((value) => String(value).toLowerCase().trim() === String(answer).toLowerCase().trim())
}

/* Public exports of a few selectors used by pages that do not need the store. */
export type { LmsState }
export { demoLmsSeed }
