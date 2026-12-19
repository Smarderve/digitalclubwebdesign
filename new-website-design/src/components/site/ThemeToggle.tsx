import { Icon } from '@iconify/react'
import { usePublicTheme } from '../../features/settings/preferences'
import { MOON_ICON, SUN_ICON } from '../../icons/phosphor-theme'
import { cn } from '../../lib/utils'

/**
 * Palette switch for the site navbar. It moves between the two public
 * three-colour identities: Green Field (`fresh`) and Digital Blue (`ocean`).
 * The selection is saved, so it survives refreshes.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { mode, toggle } = usePublicTheme()
  const isDark = mode === 'dark'

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to Green Field palette' : 'Switch to Digital Blue palette'}
      title={isDark ? 'Switch to Green Field palette' : 'Switch to Digital Blue palette'}
      onClick={toggle}
      className={cn(
        'inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-700 transition-colors hover:bg-ink-100 hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
        className,
      )}
    >
      <Icon icon={isDark ? MOON_ICON : SUN_ICON} className="h-[1.05rem] w-[1.05rem]" aria-hidden />
    </button>
  )
}
