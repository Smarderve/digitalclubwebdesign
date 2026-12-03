import { apiRequest } from './api'
import type { MemberAvatar } from './avatar'

export type AdminDashboard = {
  members: { total: number; approved: number; pending_approval: number; deactivated: number }
  events: { upcoming: number }
  newsletter: { active_subscribers: number }
  activity: { daily_active_users: number | null }
  finance: {
    period_id: number
    period_name: string
    started_on: string | null
    revenue: number
    expenses: number
    balance: number
  } | null
  recent: {
    news: { id: number; title: string; published_at: string | null }[]
    signups: { user_id: number; email: string; display_name: string | null; registered_at: string | null }[]
  }
}

// Recognised administrative positions offered for appointment. These mirror
// app.leadership.POSITIONS so the client and server present the same choices.
export const ADMIN_POSITIONS = [
  { value: 'chairperson', label: 'Chairperson' },
  { value: 'vice_chairperson', label: 'Vice Chairperson' },
  { value: 'secretary', label: 'Secretary' },
  { value: 'treasurer', label: 'Treasurer' },
  { value: 'project_manager', label: 'Project Manager' },
  { value: 'communication_branding', label: 'Communication and Branding' },
  { value: 'coordination_officer', label: 'Coordination Officer' },
  { value: 'event_planner', label: 'Event Planner' },
] as const

export type AdminPosition = (typeof ADMIN_POSITIONS)[number]['value']

export type AdminMember = {
  user_id: number
  member_id: number | null
  email: string
  display_name: string | null
  course: string | null
  year: string | null
  student_status: string | null
  role: 'student' | 'admin'
  is_approved: boolean
  is_active: boolean
  is_super_admin: boolean
  member_number: string | null
  avatar_url: string | null
  avatar?: MemberAvatar | null
  registered_at: string | null
}

export type AdminMemberDetail = AdminMember & {
  membership: { state: string; valid_from: string | null; valid_until: string | null } | null
  points: { total: number; rank: number } | null
  counts: { projects: number; reward_transactions: number } | null
  privacy: Record<string, unknown> | null
}

export type AdminAdmin = {
  user_id: number
  email: string
  display_name: string | null
  course: string | null
  year: string | null
  student_status: string | null
  is_approved: boolean
  is_active: boolean
  is_super_admin: boolean
  member_number: string | null
  avatar_url: string | null
  avatar?: MemberAvatar | null
  registered_at: string | null
  position: AdminPosition | null
  position_label: string | null
  permissions: string[]
  appointed_at: string | null
  appointed_by: number | null
  note: string | null
}

export type AdminPagination = { page: number; per_page: number; total: number; pages: number }
export type AdminMemberPage = { items: AdminMember[]; pagination: AdminPagination }

export type AdminAdminsPage = { items: AdminAdmin[]; pagination: AdminPagination }

type MemberQuery = {
  q?: string
  approval?: 'any' | 'approved' | 'pending'
  role?: 'any' | 'student' | 'admin'
  account?: 'any' | 'active' | 'deactivated'
  status?: 'any' | 'student' | 'alumni'
  page?: number
  per_page?: number
}

function queryString(params: MemberQuery) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue
    search.set(key, String(value))
  }
  const rendered = search.toString()
  return rendered ? `?${rendered}` : ''
}

export const adminApi = {
  dashboard: () => apiRequest<AdminDashboard>('/admin/dashboard'),
  members: async (params: MemberQuery = {}) => {
    const body = await apiRequest<{ data: AdminMember[]; meta?: { pagination?: AdminPagination } }>(
      `/admin/members${queryString(params)}`,
      { envelope: true },
    )
    return {
      items: body.data ?? [],
      pagination: body.meta?.pagination ?? { page: 1, per_page: body.data?.length ?? 0, total: body.data?.length ?? 0, pages: 1 },
    } satisfies AdminMemberPage
  },
  approvals: async (params: { page?: number; per_page?: number } = {}) => adminApi.members({ ...params, approval: 'pending' }),
  member: (userId: number) => apiRequest<AdminMemberDetail>(`/admin/members/${userId}`),
  updateMember: (userId: number, body: { is_active?: boolean; password?: string }) =>
    apiRequest<AdminMember>(`/admin/members/${userId}`, { method: 'PATCH', body }),

  admins: async (params: { page?: number; per_page?: number } = {}) => {
    const body = await apiRequest<{ data: AdminAdmin[]; meta?: { pagination?: AdminPagination } }>(
      `/admin/admins${queryString(params)}`,
      { envelope: true },
    )
    return {
      items: body.data ?? [],
      pagination: body.meta?.pagination ?? { page: 1, per_page: body.data?.length ?? 0, total: body.data?.length ?? 0, pages: 1 },
    } satisfies AdminAdminsPage
  },

  adminDetail: (userId: number) => apiRequest<AdminAdmin>(`/admin/admins/${userId}`),

  appointAdmin: (
    userId: number,
    position: AdminPosition,
    note?: string,
  ) =>
    apiRequest<AdminAdmin>(`/admin/admins/${userId}/appoint`, {
      method: 'POST',
      body: { position, note: note ?? undefined },
    }),

  changeAdminRole: (userId: number, position: AdminPosition) =>
    apiRequest<AdminAdmin>(`/admin/admins/${userId}/role`, {
      method: 'PATCH',
      body: { position },
    }),

  revokeAdmin: (userId: number) =>
    apiRequest<AdminMember>(`/admin/admins/${userId}/revoke`, {
      method: 'POST',
      body: {},
    }),
}
