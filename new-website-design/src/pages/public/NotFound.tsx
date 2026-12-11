import { Link } from 'react-router-dom'
import { ArrowLeft } from '../../components/ui/icons'
import { SiteHeader } from '../../components/site/SiteHeader'
import { SiteFooter } from '../../components/site/SiteFooter'
import { ButtonLink } from '../../components/ui/button'
import { homeForRole, useAuth } from '../../context/AuthContext'
import { usePublicTheme } from '../../features/settings/preferences'
import { BrandOrbit } from '../../components/site/ornaments'

export function NotFound() {
  usePublicTheme()
  const { user } = useAuth()
  const dashboard = user ? homeForRole(user.role) : null

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main" className="relative isolate flex flex-1 items-center overflow-hidden">
        <BrandOrbit className="right-0 top-1/2 hidden h-[420px] w-[420px] -translate-y-1/2 opacity-50 lg:block" />
        <div className="container-editorial relative py-20">
          <div className="max-w-[620px]">
            <p className="font-mono text-[0.75rem] text-brand-700">404 / Not found</p>
            <h1 className="mt-3 text-display-lg text-ink-950">We couldn't find that page</h1>
            <p className="mt-4 max-w-[56ch] text-[0.9375rem] leading-7 text-ink-600">
              The content may have been moved or is no longer available. Use the links below to continue.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <ButtonLink
                to={dashboard ?? '/'}
                iconLeft={<ArrowLeft className="h-4 w-4" />}
              >
                {dashboard ? 'Return to Dashboard' : 'Back to home'}
              </ButtonLink>
              <ButtonLink to="/contact" variant="outline">
                Contact the club
              </ButtonLink>
            </div>
                          <div className="mt-10 grid gap-2 border-t border-line pt-5 sm:grid-cols-2">
              {[
                { label: 'Projects', to: '/projects' },
                { label: 'Events', to: '/events' },
              ].map((item) => (
                <Link key={item.to} to={item.to} className="text-[0.8125rem] font-medium text-ink-600 hover:text-brand-800">
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}

export default NotFound
