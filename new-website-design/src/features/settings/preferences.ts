import { useCallback, useEffect, useState } from 'react'

/**
 * Application preferences. There is no account preference API yet, so the
 * selection is persisted in localStorage under a single key and applied to the
 * document root as design-token attributes.
 *
 * The palette is fixed to the three approved colours: KIUT Green #06AC6A,
 * Digital Club Blue #13A9E3 and white. Preferences only choose which of those
 * colours leads controls and whether the pale page ground leans green or blue.
 */
export type ThemeId = 'clean' | 'fresh' | 'ocean'

export type AccentId = 'default' | 'green' | 'blue'

export type Preferences = {
  theme: ThemeId
  accent: AccentId
  textScale: 'compact' | 'default' | 'large'
  motion: 'system' | 'reduced'
  contrast: 'normal' | 'high'
}

/**
 * The colour set each theme preview paints with. These mirror the CSS tokens for
 * the theme, so a preview is a miniature of the real interface, not a shared
 * illustration with a different accent line.
 */
export type ThemePreview = {
  page: string
  surface: string
  nav: string
  border: string
  text: string
  muted: string
  accent: string
  accentFg: string
}

export const THEMES: {
  id: ThemeId
  label: string
  dark: boolean
  preview: ThemePreview
}[] = [
  {
    id: 'clean',
    label: 'Digital Club',
    dark: false,
    preview: {
      page: '#FFFFFF',
      surface: '#FFFFFF',
      nav: '#FFFFFF',
      border: '#13A9E3',
      text: '#06AC6A',
      muted: '#13A9E3',
      accent: '#06AC6A',
      accentFg: '#FFFFFF',
    },
  },
  {
    id: 'fresh',
    label: 'Green Field',
    dark: false,
    preview: {
      page: '#FFFFFF',
      surface: '#FFFFFF',
      nav: '#06AC6A',
      border: '#06AC6A',
      text: '#FFFFFF',
      muted: '#FFFFFF',
      accent: '#FFFFFF',
      accentFg: '#06AC6A',
    },
  },
  {
    id: 'ocean',
    label: 'Digital Blue',
    dark: false,
    preview: {
      page: '#FFFFFF',
      surface: '#FFFFFF',
      nav: '#13A9E3',
      border: '#13A9E3',
      text: '#FFFFFF',
      muted: '#FFFFFF',
      accent: '#FFFFFF',
      accentFg: '#13A9E3',
    },
  },
]

export const ACCENTS: { id: AccentId; label: string; hex: string | null }[] = [
  { id: 'default', label: 'Theme default', hex: null },
  { id: 'green', label: 'KIUT Green', hex: '#06AC6A' },
  { id: 'blue', label: 'Digital Club Blue', hex: '#13A9E3' },
]

export const DEFAULT_PREFERENCES: Preferences = {
  theme: 'fresh',
  accent: 'default',
  textScale: 'default',
  motion: 'system',
  contrast: 'normal',
}

const STORAGE_KEY = 'kiut-preferences-v1'
const CHANGE_EVENT = 'kiut-preferences-change'
const TEXT_SCALE: Record<Preferences['textScale'], string> = {
  compact: '93.75%',
  default: '100%',
  large: '112.5%',
}

/** Keys from earlier palettes, mapped onto the three-colour themes. */
const LEGACY_THEMES: Record<string, ThemeId> = {
  light: 'clean',
  yellow: 'fresh',
  sand: 'fresh',
  glass: 'clean',
  'dark-green': 'ocean',
  midnight: 'ocean',
  forest: 'ocean',
  'ocean-dark': 'ocean',
  slate: 'ocean',
  night: 'ocean',
}

export function readPreferences(): Preferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_PREFERENCES
    const parsed = JSON.parse(raw) as Partial<Preferences> & { theme?: string }
    const requested = parsed.theme ? LEGACY_THEMES[parsed.theme] ?? parsed.theme : undefined
    return {
      theme: THEMES.some((theme) => theme.id === requested) ? (requested as ThemeId) : DEFAULT_PREFERENCES.theme,
      accent: ACCENTS.some((accent) => accent.id === parsed.accent) ? (parsed.accent as AccentId) : 'default',
      textScale: parsed.textScale === 'compact' || parsed.textScale === 'large' ? parsed.textScale : 'default',
      motion: parsed.motion === 'reduced' ? 'reduced' : 'system',
      contrast: parsed.contrast === 'high' ? 'high' : 'normal',
    }
  } catch {
    return DEFAULT_PREFERENCES
  }
}

/** Resolve a swatch to the approved brand colour, if it selects one. */
export function accentHex(accent: AccentId): string | null {
  return ACCENTS.find((item) => item.id === accent)?.hex ?? null
}

const ACCENT_TOKENS: Record<Exclude<AccentId, 'default'>, Record<string, string>> = {
  green: {
    '--accent': '6 172 106',
    '--accent-hover': '19 169 227',
    '--accent-fg': '255 255 255',
    '--ring': '6 172 106',
    '--nav-hover': '214 243 230',
    '--nav-active': '214 243 230',
    '--nav-active-text': '6 172 106',
    '--btn-primary': '6 172 106',
    '--btn-primary-hover': '19 169 227',
    '--btn-primary-fg': '255 255 255',
    '--focus-ring': '0 0 0 3px rgb(6 172 106 / 0.35)',
  },
  blue: {
    '--accent': '19 169 227',
    '--accent-hover': '6 172 106',
    '--accent-fg': '255 255 255',
    '--ring': '19 169 227',
    '--nav-hover': '214 243 250',
    '--nav-active': '214 243 250',
    '--nav-active-text': '19 169 227',
    '--btn-primary': '19 169 227',
    '--btn-primary-hover': '6 172 106',
    '--btn-primary-fg': '255 255 255',
    '--focus-ring': '0 0 0 3px rgb(19 169 227 / 0.35)',
  },
}

const ACCENT_PROPS = [
  '--accent',
  '--accent-hover',
  '--accent-fg',
  '--ring',
  '--nav-hover',
  '--nav-active',
  '--nav-active-text',
  '--btn-primary',
  '--btn-primary-hover',
  '--btn-primary-fg',
  '--focus-ring',
]

function applyAccent(accent: AccentId) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  for (const name of ACCENT_PROPS) root.style.removeProperty(name)
  if (accent === 'default') return
  const tokens = ACCENT_TOKENS[accent]
  for (const [name, value] of Object.entries(tokens)) root.style.setProperty(name, value)
}

export function applyPreferences(preferences: Preferences) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const theme = THEMES.find((entry) => entry.id === preferences.theme) ?? THEMES[0]
  root.dataset.theme = theme.id
  root.dataset.contrast = preferences.contrast
  root.dataset.motion = preferences.motion
  root.style.fontSize = TEXT_SCALE[preferences.textScale]
  root.style.colorScheme = 'light'
  applyAccent(preferences.accent)
}

export function savePreferences(next: Preferences) {
  applyPreferences(next)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    /* storage can be unavailable; the live theme still applies */
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: next }))
}

export function resetPreferences() {
  savePreferences(DEFAULT_PREFERENCES)
}

/**
 * The public palette switch resolves to one of two light identities: the green
 * field (`fresh`) or the blue field (`ocean`). `dark` is kept as the type name
 * for the switch state, but both modes are strictly light brand surfaces.
 */
export type ColorMode = 'light' | 'dark'

export function readColorMode(): ColorMode {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Preferences> & { theme?: string }
      const id = parsed.theme ? LEGACY_THEMES[parsed.theme] ?? parsed.theme : undefined
      if (id === 'ocean') return 'dark'
    }
  } catch {
    /* fall through to the green default */
  }
  return 'light'
}

/** Public surfaces use the Green Field palette by default and Digital Blue on switch. */
export function applyColorMode(mode: ColorMode) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.dataset.theme = mode === 'dark' ? 'ocean' : 'fresh'
  root.style.colorScheme = 'light'
  applyAccent(readPreferences().accent)
}

/**
 * Palette switch for the public site, shared by the navbar control and the
 * public layouts. The selection is written through the existing preference
 * store, so dashboards and the footer follow the same theme.
 */
export function usePublicTheme() {
  const [mode, setMode] = useState<ColorMode>(readColorMode)

  useEffect(() => {
    applyColorMode(mode)
  }, [mode])

  useEffect(() => {
    const sync = () => setMode(readColorMode())
    window.addEventListener(CHANGE_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const setColorMode = useCallback((next: ColorMode) => {
    savePreferences({ ...readPreferences(), theme: next === 'dark' ? 'ocean' : 'fresh' })
    setMode(next)
  }, [])

  const toggle = useCallback(() => {
    setColorMode(readColorMode() === 'dark' ? 'light' : 'dark')
  }, [setColorMode])

  return { mode, setColorMode, toggle }
}

export function usePreferences() {
  const [preferences, setPreferences] = useState<Preferences>(() => readPreferences())

  useEffect(() => {
    applyPreferences(preferences)
    const onChange = (event: Event) => {
      const detail = (event as CustomEvent<Preferences>).detail
      setPreferences(detail ?? readPreferences())
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setPreferences(readPreferences())
    }
    window.addEventListener(CHANGE_EVENT, onChange)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(CHANGE_EVENT, onChange)
      window.removeEventListener('storage', onStorage)
    }
  }, [preferences])

  return {
    preferences,
    setTheme: (theme: ThemeId) => savePreferences({ ...preferences, theme }),
    setAccent: (accent: AccentId) => savePreferences({ ...preferences, accent }),
    update: (patch: Partial<Preferences>) => savePreferences({ ...preferences, ...patch }),
    reset: resetPreferences,
  }
}
