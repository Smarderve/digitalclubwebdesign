import { useState } from 'react'
import { ArrowLeft, Bell, BellOff, CheckCheck, ChevronRight } from '../../components/ui/icons'
import { Link, useParams } from 'react-router-dom'
import { memberApi } from '../../lib/memberApi'
import { useMemberData } from '../../lib/useMemberData'
import { ErrorBlock, LoadingBlock } from '../../components/app/DataState'
import { PageHeader } from '../../components/app/primitives'
import { Badge, Button, Card, EmptyState, Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui'
import { cn, formatDate } from '../../lib/utils'
import { useToast } from '../../context/ToastContext'

function relativeTime(value: string) {
  const diff = Date.now() - new Date(value).getTime()
  const hours = Math.round(diff / 36e5)
  if (hours < 24) return `${Math.max(1, hours)}h ago`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days}d ago`
  return formatDate(value)
}

export function MemberNotifications() {
  const { push } = useToast()
  const { data, loading, error, reload } = useMemberData(() => memberApi.notifications(), [])
  const [tab, setTab] = useState('all')
  const [marking, setMarking] = useState(false)
  const items = data?.items ?? []
  const visible = tab === 'unread' ? items.filter((item) => !item.is_read) : items

  async function markAllRead() {
    setMarking(true)
    try {
      await memberApi.markAllNotificationsRead()
      push({ tone: 'success', title: 'Notifications marked as read' })
      reload()
    } catch (cause) {
      push({ tone: 'error', title: 'Could not mark notifications as read', description: cause instanceof Error ? cause.message : 'Try again.' })
    } finally {
      setMarking(false)
    }
  }

  if (loading && !data) return <><PageHeader title="Notifications" /><LoadingBlock rows={4} /></>
  if (error || !data) return <><PageHeader title="Notifications" /><ErrorBlock message={error ?? 'Notifications could not be loaded.'} onRetry={reload} /></>

  const unread = items.filter((item) => !item.is_read).length
  return (
    <>
      <PageHeader title="Notifications" breadcrumbs={[{ label: 'Member', to: '/member' }, { label: 'Notifications' }]} actions={<Button variant="outline" size="sm" iconLeft={<CheckCheck className="h-3.5 w-3.5" />} disabled={unread === 0 || marking} onClick={() => void markAllRead()}>{marking ? 'Marking…' : 'Mark all as read'}</Button>} />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList ariaLabel="Notification filters"><TabsTrigger value="all">All ({items.length})</TabsTrigger><TabsTrigger value="unread">Unread ({unread})</TabsTrigger></TabsList>
        <TabsContent value={tab}>
          <div className="mt-4 overflow-hidden rounded-lg border border-line bg-surface">
            {visible.length ? <ul className="divide-y divide-line">{visible.map((item) => <li key={item.id}><Link to={`/member/notifications/${item.id}`} className={cn('group flex items-start gap-3 px-4 py-4 transition-colors hover:bg-ink-50/60', !item.is_read && 'bg-brand-50/25')}><span className={cn('mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[5px]', !item.is_read ? 'bg-brand-50 text-brand-700' : 'bg-ink-50 text-ink-400')}><Bell className="h-3.5 w-3.5" aria-hidden /></span><span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><span className={cn('text-[0.8125rem] text-ink-900', item.is_read ? 'font-medium' : 'font-semibold')}>{item.title}</span>{!item.is_read ? <span className="h-1.5 w-1.5 rounded-full bg-brand-600" aria-label="Unread" /> : null}</span>{item.message ? <span className="mt-1 block text-[0.75rem] text-ink-500">{item.message}</span> : null}<span className="mt-1.5 flex flex-wrap items-center gap-2 text-[0.6875rem] text-ink-400"><Badge tone="outline">Club notice</Badge><span>{relativeTime(item.created_at)}</span></span></span><ChevronRight className="mt-1 h-4 w-4 shrink-0 text-ink-300" aria-hidden /></Link></li>)}</ul> : <div className="p-4"><EmptyState icon={<BellOff className="h-4 w-4" aria-hidden />} title={tab === 'unread' ? 'No unread notifications' : 'No notifications yet'} description="Club notices, competition results and team updates appear here." /></div>}
          </div>
        </TabsContent>
      </Tabs>
      <p className="mt-3 text-[0.6875rem] leading-5 text-ink-400">Follow activity and requests are available in your Social profile tab. The current Flask social API does not generate notification records for them.</p>
    </>
  )
}

export function MemberNotificationDetail() {
  const { id } = useParams()
  const { data: item, loading, error, reload } = useMemberData(() => memberApi.notification(Number(id)), [id])
  const [marking, setMarking] = useState(false)
  if (loading && !item) return <LoadingBlock rows={3} />
  if (error || !item) return <ErrorBlock message={error ?? 'Notification not found.'} onRetry={reload} />
  const notification = item

  async function markRead() {
    if (notification.is_read || marking) return
    setMarking(true)
    try { await memberApi.markNotificationRead(notification.id); reload() } finally { setMarking(false) }
  }

  return <><Link to="/member/notifications" className="mb-4 inline-flex items-center gap-1.5 text-[0.75rem] font-medium text-ink-500 hover:text-ink-900"><ArrowLeft className="h-3.5 w-3.5" aria-hidden />All notifications</Link><Card><div className="border-b border-line px-5 py-4"><div className="flex flex-wrap items-center gap-2"><Badge tone="outline">Club notice</Badge><span className="text-[0.6875rem] text-ink-400">{formatDate(notification.created_at, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></div><h1 className="mt-2 text-[1.375rem] font-semibold leading-snug text-ink-950">{notification.title}</h1></div><div className="px-5 py-5"><p className="max-w-[68ch] text-[0.875rem] leading-7 text-ink-700">{notification.message ?? 'This club notice has no additional message.'}</p>{!notification.is_read ? <Button className="mt-5" size="sm" disabled={marking} onClick={() => void markRead()}>Mark as read</Button> : null}</div></Card></>
}
