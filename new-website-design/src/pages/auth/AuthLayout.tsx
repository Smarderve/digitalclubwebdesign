import { Link, Outlet, useLocation } from 'react-router-dom'
import { ArrowLeft } from '../../components/ui/icons'
import { BrandOrbit, CompassArc, FlowRule } from '../../components/site/ornaments'

/**
 * Authentication shell: a single centred column.
 *
 * The form is the only visual focus. One white surface on the light page
 * background, with a slim header and footer for navigation; one quiet orbit
 * behind the surface, and no second panel or promotional column.
 */
export function AuthLayout() {
  const { pathname } = useLocation()

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="px-4 pt-5 sm:px-6">
        <div className="mx-auto flex w-full max-w-[440px] items-center justify-between gap-4">
          <Link
            to="/"
            className="group inline-flex items-center gap-1.5 py-1 text-[0.75rem] text-ink-600 transition-colors hover:text-ink-950"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-300 ease-smooth group-hover:-translate-x-0.5" aria-hidden />
            Back to website
          </Link>
          <span className="text-[0.6875rem] text-ink-500">KIUT Digital Club</span>
        </div>
      </header>

      <main className="relative flex flex-1 items-start justify-center px-4 pb-12 pt-6 sm:items-center sm:px-6 sm:pb-10">
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <BrandOrbit
            className="left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 opacity-60 md:h-[620px] md:w-[620px]"
          />
          <CompassArc tone="green" speed={29} className="-left-24 bottom-0 h-[300px] w-[300px] opacity-20 md:h-[380px] md:w-[380px]" />
          <FlowRule speed={23} className="inset-x-6 bottom-12 h-4 opacity-40" />
        </div>
        <div className="relative w-full max-w-[440px] rounded-[14px] border border-line bg-surface px-5 py-7 shadow-xs sm:px-8 sm:py-9">
          <div key={pathname} className="page-enter">
            <Outlet />
          </div>
        </div>
      </main>

      <footer className="px-4 pb-6 sm:px-6">
        <p className="mx-auto max-w-[440px] text-center text-[0.6875rem] leading-5 text-ink-500">
          KIUT Digital Club · Student technology community
        </p>
      </footer>
    </div>
  )
}
