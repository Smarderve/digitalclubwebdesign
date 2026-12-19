/** The avatar choices the API accepts, and the palette they render with. */
export type AvatarIcon =
  | 'developer'
  | 'geometric'
  | 'line'
  | 'minimal'
  | 'circuit'
  | 'analyst'
  | 'builder'
  | 'creator'
  | 'mentor'
  | 'community'

export type AvatarTheme =
  | 'forest'
  | 'jade'
  | 'slate'
  | 'ocean'
  | 'teal'
  | 'clay'
  | 'indigo'
  | 'stone'

export type AvatarVariant = 'male' | 'female' | 'neutral'

export type MemberAvatar = {
  kind: 'photo' | 'icon' | 'default'
  url: string | null
  icon: AvatarIcon | null
  variant: AvatarVariant | null
  theme: AvatarTheme
}

export const AVATAR_ICONS: { id: AvatarIcon; label: string }[] = [
  { id: 'developer', label: 'Developer' },
  { id: 'geometric', label: 'Geometric' },
  { id: 'line', label: 'Line art' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'circuit', label: 'Circuit' },
  { id: 'analyst', label: 'Analyst' },
  { id: 'builder', label: 'Builder' },
  { id: 'creator', label: 'Creator' },
  { id: 'mentor', label: 'Mentor' },
  { id: 'community', label: 'Community' },
]

/** KIUT Green and Digital Club Blue only; solid fills keep white art legible. */
export const AVATAR_THEMES: { id: AvatarTheme; label: string; background: string }[] = [
  { id: 'forest', label: 'Green', background: '#06AC6A' },
  { id: 'jade', label: 'Green', background: '#06AC6A' },
  { id: 'slate', label: 'Blue', background: '#13A9E3' },
  { id: 'ocean', label: 'Blue', background: '#13A9E3' },
  { id: 'teal', label: 'Green', background: '#06AC6A' },
  { id: 'clay', label: 'Blue', background: '#13A9E3' },
  { id: 'indigo', label: 'Blue', background: '#13A9E3' },
  { id: 'stone', label: 'Green', background: '#06AC6A' },
]

export function avatarBackground(theme: AvatarTheme | null | undefined) {
  return (AVATAR_THEMES.find((item) => item.id === theme) ?? AVATAR_THEMES[0]).background
}

/** Stable neutral presentation for payloads that predate the avatar descriptor. */
export function fallbackAvatar(seed?: string | number | null): MemberAvatar {
  const text = String(seed ?? 'member')
  let hash = 0
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) % 100000
  }
  return {
    kind: 'default',
    url: null,
    icon: null,
    variant: 'neutral',
    theme: AVATAR_THEMES[hash % AVATAR_THEMES.length].id,
  }
}

export const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'rather_not_say', label: 'Rather not say' },
] as const

export type Gender = (typeof GENDER_OPTIONS)[number]['value']
