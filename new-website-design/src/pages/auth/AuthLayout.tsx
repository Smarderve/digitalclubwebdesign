import { Link, Outlet, useLocation } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

/**
 * Authentication shell: a single centred column.
 *
 * The form is the only visual focus. One white surface on the light page
 * background, with a slim header and footer for navigation; no second panel,
 * no promotional column and no decorative background.
 */
export function AuthLayout() {
  const { pathname } = useLocation()

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="px-4 pt-5 sm:px-6">
        <div className="mx-auto flex w-full max-w-[440px] items-center justify-between gap-4">
          <Link
            to="/"
            className="group inline-flex items-center gap-1.5 py-1 text-[0.75rem] text-ink-500 transition-colors hover:text-brand-800"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-300 ease-smooth group-hover:-translate-x-0.5" aria-hidden />
            Back to website
          </Link>
          <span className="text-[0.625rem] uppercase tracking-[0.16em] text-ink-400">KIUT Digital Club</span>
        </div>
      </header>

      <main className="flex flex-1 items-start justify-center px-4 pb-12 pt-6 sm:items-center sm:px-6 sm:pb-10">
        <div className="w-full max-w-[440px] rounded-[14px] border border-line bg-surface px-5 py-7 shadow-xs sm:px-8 sm:py-9">
          <div key={pathname} className="page-enter">
            <Outlet />
          </div>
        </div>
      </main>

      <footer className="px-4 pb-6 sm:px-6">
        <p className="mx-auto max-w-[440px] text-center text-[0.6875rem] leading-5 text-ink-400">
          KIUT Digital Club · Student technology community
        </p>
      </footer>
    </div>
  )
}
