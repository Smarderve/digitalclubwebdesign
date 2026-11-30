/**
 * Digital Club membership presentation.
 *
 * These are the club's approved plan descriptions. They are copy, not
 * entitlement rules: the server decides membership state from verified
 * payments, and no feature in the dashboard is blocked by this file.
 */

export const PREMIUM_PRICE = 10000
export const PREMIUM_PRICE_LABEL = 'TSh 10,000'

export type PlanBenefit = {
  title: string
  detail: string
}

export const FREE_BENEFITS: string[] = [
  'Member profile and Digital ID',
  'Member search and social features',
  'Public learning resources',
  'Selected learning sessions',
  'General club activities and public events',
  'General competitions',
  'Community projects',
  'Basic learning progress information',
  'Standard KIUTBOT access',
]

export const PREMIUM_BENEFITS: PlanBenefit[] = [
  {
    title: 'Full Learning Hub access',
    detail: 'The full learning library, premium resources and structured, advanced pathways.',
  },
  {
    title: 'Unlimited warmup challenges',
    detail: 'More opportunities to practise and strengthen technical skills.',
  },
  {
    title: 'Exclusive workshops and training',
    detail: 'Premium workshops, specialised training and learning sessions.',
  },
  {
    title: 'Premium competitions and hackathons',
    detail: 'Exclusive challenges, competitions and eligible hackathons.',
  },
  {
    title: 'Guided practical projects',
    detail: 'Structured project programmes and practical learning opportunities.',
  },
  {
    title: 'Advanced learning analytics',
    detail: 'Detailed personal learning progress and performance insights.',
  },
  {
    title: 'Higher KIUTBOT usage allowance',
    detail: 'Increased access to the KIUTBOT learning assistant.',
  },
  {
    title: 'Premium learning materials',
    detail: 'Additional learning materials and eligible downloadable resources.',
  },
]

export type ComparisonValue = 'included' | 'not-included' | string

export const COMPARISON_ROWS: { benefit: string; free: ComparisonValue; premium: ComparisonValue }[] = [
  { benefit: 'Member profile and Digital ID', free: 'included', premium: 'included' },
  { benefit: 'Member search and social features', free: 'included', premium: 'included' },
  { benefit: 'Public learning resources', free: 'included', premium: 'included' },
  { benefit: 'Full Learning Hub library', free: 'Selected resources', premium: 'Full access' },
  { benefit: 'Warmup challenges', free: 'Standard access', premium: 'Unlimited' },
  { benefit: 'General competitions', free: 'General access', premium: 'Expanded access' },
  { benefit: 'Premium-exclusive competitions', free: 'not-included', premium: 'included' },
  { benefit: 'General community projects', free: 'included', premium: 'included' },
  { benefit: 'Guided project programmes', free: 'not-included', premium: 'included' },
  { benefit: 'Learning analytics', free: 'Basic progress', premium: 'Advanced analytics' },
  { benefit: 'KIUTBOT', free: 'Standard access', premium: 'Higher usage allowance' },
  { benefit: 'General club events', free: 'included', premium: 'included' },
  { benefit: 'Premium workshops', free: 'not-included', premium: 'included' },
]
