import { PageHeader } from '../../components/app/primitives'
import { Card } from '../../components/ui'
import { EmptyState } from '../../components/ui'

/**
 * The admin Leaders page has been removed from the application. Leadership records
 * are no longer managed through a separate Leaders section. Administrative access is
 * managed in the Admins section, where existing members are promoted and assigned an
 * explicit leadership role.
 */
export function AdminLeaders() {
  return (
    <>
      <PageHeader
        title="Leaders"
        breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Leaders' }]}
      />
      <Card>
        <div className="p-5">
          <EmptyState
            title="This page is no longer available"
            description="Administrative access is managed in the Admins section. There is no separate Leaders page."
            action={
              <a href="/admin/admins" className="text-brand-800 underline">
                Open Admins
              </a>
            }
          />
        </div>
      </Card>
    </>
  )
}
