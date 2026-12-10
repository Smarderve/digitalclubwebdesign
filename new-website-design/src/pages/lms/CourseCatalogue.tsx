import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { SearchX } from '../../components/ui/icons'
import { PageHeader } from '../../components/app/primitives'
import { Button } from '../../components/ui/button'
import { EmptyState } from '../../components/ui/misc'
import { Select } from '../../components/ui/field'
import { Segmented } from '../../components/ui/tabs'
import { CourseCard, LmsNav, useLmsLearner } from '../../features/lms/components'
import { courseProgress, enrollmentFor, useLms } from '../../features/lms/store'
import type { AccessKind, Difficulty } from '../../features/lms/types'

const DIFFICULTIES: Array<Difficulty | 'all'> = ['all', 'Beginner', 'Intermediate', 'Advanced']
const ACCESS: Array<AccessKind | 'all'> = ['all', 'free', 'partial', 'premium', 'cert-restricted']

export function CourseCatalogue() {
  const learner = useLmsLearner()
  const lms = useLms()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [difficulty, setDifficulty] = useState<Difficulty | 'all'>('all')
  const [access, setAccess] = useState<AccessKind | 'all'>('all')
  const [onlyEnrolled, setOnlyEnrolled] = useState<'all' | 'enrolled' | 'new'>('all')

  const categories = useMemo(() => Array.from(new Set(lms.courses.map((course) => course.category))).sort(), [lms.courses])
  const published = lms.courses.filter((course) => course.status === 'published')

  const visible = published.filter((course) => {
    const enrollment = enrollmentFor(learner.id, course.id)
    if (category !== 'all' && course.category !== category) return false
    if (difficulty !== 'all' && course.difficulty !== difficulty) return false
    if (access !== 'all' && course.access !== access) return false
    if (onlyEnrolled === 'enrolled' && !enrollment) return false
    if (onlyEnrolled === 'new' && enrollment) return false
    if (!query.trim()) return true
    const haystack = `${course.title} ${course.summary} ${course.category} ${course.outcomes.join(' ')}`.toLowerCase()
    return haystack.includes(query.trim().toLowerCase())
  })

  const reset = () => {
    setQuery('')
    setCategory('all')
    setDifficulty('all')
    setAccess('all')
    setOnlyEnrolled('all')
  }

  return (
    <>
      <PageHeader
        title="Course catalogue"
        description="Structured club courses with free, partially free and Premium access. All content is demonstration material."
        breadcrumbs={[{ label: 'Learning hub', to: '/member/learning' }, { label: 'Courses' }]}
      />
      <LmsNav base="/member/learning" active="courses" />

      <div className="rounded-lg border border-line bg-surface">
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative min-w-[200px] flex-1 sm:max-w-[320px]">
            <SearchIcon />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search courses and outcomes"
              aria-label="Search courses"
              className="h-9 w-full rounded-sm border border-ink-200 bg-surface pl-8 pr-3 text-[0.8125rem] text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>
          <Segmented
            label="Enrollment filter"
            value={onlyEnrolled}
            onChange={(value) => setOnlyEnrolled(value as 'all' | 'enrolled' | 'new')}
            options={[
              { value: 'all', label: 'All', count: published.length },
              { value: 'enrolled', label: 'Enrolled' },
              { value: 'new', label: 'Not started' },
            ]}
          />
          <p className="text-[0.6875rem] text-ink-400 sm:ml-auto">
            {visible.length} of {published.length} courses
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3 border-t border-line px-4 py-3">
          <label className="text-[0.75rem] font-medium text-ink-600">
            Category
            <Select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              aria-label="Filter by category"
              className="mt-1 h-8 min-w-[150px] text-[0.75rem]"
            >
              <option value="all">All categories</option>
              {categories.map((entry) => (
                <option key={entry} value={entry}>
                  {entry}
                </option>
              ))}
            </Select>
          </label>
          <label className="text-[0.75rem] font-medium text-ink-600">
            Level
            <Select
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value as Difficulty | 'all')}
              aria-label="Filter by level"
              className="mt-1 h-8 min-w-[130px] text-[0.75rem]"
            >
              {DIFFICULTIES.map((entry) => (
                <option key={entry} value={entry}>
                  {entry === 'all' ? 'All levels' : entry}
                </option>
              ))}
            </Select>
          </label>
          <label className="text-[0.75rem] font-medium text-ink-600">
            Access
            <Select
              value={access}
              onChange={(event) => setAccess(event.target.value as AccessKind | 'all')}
              aria-label="Filter by access"
              className="mt-1 h-8 min-w-[160px] text-[0.75rem]"
            >
              {ACCESS.map((entry) => (
                <option key={entry} value={entry}>
                  {entry === 'all' ? 'Any access' : entry === 'cert-restricted' ? 'Premium certificate' : entry}
                </option>
              ))}
            </Select>
          </label>
        </div>
      </div>

      <div className="mt-5">
        {visible.length ? (
          <div data-reveal-group className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((course) => {
              const enrollment = enrollmentFor(learner.id, course.id)
              return (
                <CourseCard
                  key={course.id}
                  course={course}
                  enrolled={Boolean(enrollment)}
                  progress={courseProgress(course, enrollment)}
                  href={`/member/learning/courses/${course.id}`}
                />
              )
            })}
          </div>
        ) : (
          <EmptyState
            icon={<SearchX className="h-6 w-6" aria-hidden />}
            title="No courses match these filters"
            description="Try clearing the search or choosing a broader access type. New courses appear here once an administrator publishes them."
            action={
              <Button variant="outline" size="sm" onClick={reset}>
                Clear filters
              </Button>
            }
          />
        )}
      </div>

      <p className="mt-4 text-[0.6875rem] leading-5 text-ink-400">
        Course descriptions, modules and assessments are fictional demonstration content. KIUT Digital Club does not claim
        accreditation for them. <Link to="/member/learning/certificates" className="text-brand-800 hover:underline">Certificate policy</Link>
      </p>
    </>
  )
}

function SearchIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" strokeLinecap="round" />
    </svg>
  )
}

export default CourseCatalogue
