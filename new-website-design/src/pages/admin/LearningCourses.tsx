import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from '../../components/ui/icons'
import { PageHeader } from '../../components/app/primitives'
import { Badge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Card, CardHeader } from '../../components/ui/card'
import { Input, Select } from '../../components/ui/field'
import { TBody, TD, TH, THead, TR, TableWrap } from '../../components/ui/table'
import { useToast } from '../../context/ToastContext'
import { AccessBadge, formatDate, statusTone } from '../../features/lms/components'
import { lmsActions, useLms } from '../../features/lms/store'
import type { AccessKind, Difficulty } from '../../features/lms/types'

export function AdminLearningCourses() {
  const lms = useLms()
  const { push } = useToast()
  const [creating, setCreating] = useState(false)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Web Development')
  const [difficulty, setDifficulty] = useState<Difficulty>('Beginner')
  const [access, setAccess] = useState<AccessKind>('free')
  const [summary, setSummary] = useState('')

  const categories = Array.from(new Set(lms.courses.map((course) => course.category)))

  const create = () => {
    if (!title.trim()) {
      push({ tone: 'error', title: 'A course title is required' })
      return
    }
    const result = lmsActions.createCourse({ title, category, difficulty, access, summary })
    push({ tone: 'success', title: 'Draft created', description: result.message })
    setCreating(false)
    setTitle('')
    setSummary('')
  }

  return (
    <>
      <PageHeader
        title="Courses"
        description="Create, publish, archive and inspect the curriculum. Every action is local to this demo."
        breadcrumbs={[{ label: 'Learning management', to: '/admin/learning' }, { label: 'Courses' }]}
        actions={
          <Button size="sm" iconLeft={<Plus className="h-4 w-4" />} onClick={() => setCreating((open) => !open)}>
            New course
          </Button>
        }
      />

      {creating ? (
        <Card className="mb-5">
          <CardHeader title="New demo course" description="Starts as a draft with no modules; publish once the curriculum exists." />
          <div className="grid gap-3 px-5 py-4 sm:grid-cols-2">
            <label className="text-[0.75rem] font-medium text-ink-700">
              Title
              <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Introduction to Cloud Computing" className="mt-1" />
            </label>
            <label className="text-[0.75rem] font-medium text-ink-700">
              Category
              <Select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-1">
                {categories.map((entry) => (
                  <option key={entry} value={entry}>{entry}</option>
                ))}
              </Select>
            </label>
            <label className="text-[0.75rem] font-medium text-ink-700">
              Difficulty
              <Select value={difficulty} onChange={(event) => setDifficulty(event.target.value as Difficulty)} className="mt-1">
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </Select>
            </label>
            <label className="text-[0.75rem] font-medium text-ink-700">
              Access
              <Select value={access} onChange={(event) => setAccess(event.target.value as AccessKind)} className="mt-1">
                <option value="free">Fully free</option>
                <option value="partial">Partially free</option>
                <option value="premium">Premium only</option>
                <option value="cert-restricted">Free learning · Premium certificate</option>
              </Select>
            </label>
            <label className="text-[0.75rem] font-medium text-ink-700 sm:col-span-2">
              Summary
              <Input value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="One sentence a learner would understand" className="mt-1" />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3">
            <Button size="sm" onClick={create}>Create draft</Button>
            <Button variant="ghost" size="sm" onClick={() => setCreating(false)}>Cancel</Button>
            <p className="text-[0.6875rem] text-ink-400">Nothing is sent to a server; the course is stored in this browser.</p>
          </div>
        </Card>
      ) : null}

      <Card>
        <TableWrap>
          <THead>
            <TR>
              <TH>Course</TH>
              <TH>Access</TH>
              <TH>Certificate</TH>
              <TH>Modules</TH>
              <TH>Enrolled</TH>
              <TH>Status</TH>
              <TH>Updated</TH>
              <TH>Actions</TH>
            </TR>
          </THead>
          <TBody>
            {lms.courses.map((course) => (
              <TR key={course.id}>
                <TD>
                  <Link to={`/admin/learning/courses/${course.id}`} className="font-medium text-ink-900 hover:text-brand-900">
                    {course.title}
                  </Link>
                  <p className="text-[0.6875rem] text-ink-400">{course.category} · {course.difficulty} · v{course.version}</p>
                </TD>
                <TD><AccessBadge access={course.access} /></TD>
                <TD>
                  <span className="text-[0.75rem] text-ink-600">
                    {course.certificate === 'none' ? 'None' : course.certificate === 'premium' ? 'Premium' : 'Free'}
                  </span>
                </TD>
                <TD className="tabular">{course.modules.length}</TD>
                <TD className="tabular">{lms.enrollments.filter((enrollment) => enrollment.courseId === course.id).length}</TD>
                <TD><Badge tone={statusTone(course.status)}>{course.status}</Badge></TD>
                <TD className="whitespace-nowrap text-[0.75rem] text-ink-500">{formatDate(course.updatedAt, { day: 'numeric', month: 'short' })}</TD>
                <TD>
                  <div className="flex flex-wrap gap-1.5">
                    {course.status !== 'published' ? (
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => {
                          const result = lmsActions.setCourseStatus(course.id, 'published')
                          push({ tone: result.ok ? 'success' : 'error', title: result.ok ? 'Published' : 'Cannot publish', description: result.message })
                        }}
                      >
                        Publish
                      </Button>
                    ) : null}
                    {course.status !== 'archived' ? (
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => {
                          const result = lmsActions.setCourseStatus(course.id, 'archived')
                          push({ tone: result.ok ? 'info' : 'error', title: result.ok ? 'Archived' : 'Could not archive', description: result.message })
                        }}
                      >
                        Archive
                      </Button>
                    ) : (
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => {
                          lmsActions.setCourseStatus(course.id, 'draft')
                          push({ tone: 'info', title: 'Moved to draft' })
                        }}
                      >
                        Restore draft
                      </Button>
                    )}
                  </div>
                </TD>
              </TR>
            ))}
          </TBody>
        </TableWrap>
      </Card>

      <p className="mt-4 text-[0.6875rem] leading-5 text-ink-400">
        Archived courses keep their issued certificates and history; destructive deletion is deliberately not offered.
      </p>
    </>
  )
}

export default AdminLearningCourses
