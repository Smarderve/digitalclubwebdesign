import { apiRequest } from './api'

export type FinanceOverview = {
  plan: { name: string; price: number; currency: string }
  semester: { label: string; start: string; end: string; configured: boolean }
  providers: { id: string; label: string }[]
  totals: {
    consumed_amount: number
    consumed_transactions: number
    available_transactions: number
    disputed_transactions: number
    pending_claims: number
    approved_claims: number
    rejected_claims: number
  }
}

export type FinanceTransaction = {
  id: number
  provider: string
  provider_label: string
  reference: string
  amount: number
  currency: string
  recipient: string | null
  paid_at: string | null
  status: 'available' | 'claimed' | 'matched' | 'consumed' | 'reversed' | 'disputed'
  note: string | null
  recorded_by: string | null
  recorded_at: string | null
  consumed_payment_id: number | null
  member: { id: number; name: string; member_number: string | null } | null
}

export type FinanceClaim = {
  id: number
  member: { id: number; name: string; member_number: string | null; course: string | null } | null
  method: string
  provider: string | null
  provider_label: string | null
  reference: string | null
  amount: number
  status: string
  semester: string | null
  submitted_at: string | null
  verified_at: string | null
  rejection_reason: string | null
  evidence_available: boolean
  transaction_id: number | null
}

type Page<T> = { items: T[]; total: number; page: number; per_page: number }

export const financeApi = {
  overview: () => apiRequest<FinanceOverview>('/admin/finance/overview'),
  transactions: (params: { query?: string; provider?: string; status?: string; date?: string } = {}) => {
    const search = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
      if (value) search.set(key, value)
    }
    const rendered = search.toString()
    return apiRequest<Page<FinanceTransaction>>(`/admin/finance/transactions${rendered ? `?${rendered}` : ''}`)
  },
  createTransaction: (body: {
    provider: string
    reference: string
    amount: number
    currency: string
    paid_at?: string
    recipient?: string
    note?: string
  }) => apiRequest<{ transaction: FinanceTransaction; matched: boolean; matched_payment_id: number | null }>('/admin/finance/transactions', { method: 'POST', body }),
  matchTransaction: (id: number) =>
    apiRequest<{ matched: boolean; payment_id: number | null }>(`/admin/finance/transactions/${id}/match`, { method: 'POST' }),
  claims: (params: { status?: string; method?: string } = {}) => {
    const search = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
      if (value) search.set(key, value)
    }
    const rendered = search.toString()
    return apiRequest<Page<FinanceClaim>>(`/admin/finance/claims${rendered ? `?${rendered}` : ''}`)
  },
  approveClaim: (id: number) =>
    apiRequest<FinanceClaim>(`/admin/finance/claims/${id}/approve`, { method: 'POST' }),
  rejectClaim: (id: number, reason: string) =>
    apiRequest<FinanceClaim>(`/admin/finance/claims/${id}/reject`, { method: 'POST', body: { reason } }),
  evidenceUrl: (id: number) => `/api/v1/admin/finance/claims/${id}/evidence`,
}
