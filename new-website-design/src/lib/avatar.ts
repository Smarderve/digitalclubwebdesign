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

/** KIUT Green and Digital Club Blue only; every option keeps white art legible. */
export const AVATAR_THEMES: { id: AvatarTheme; label: string; background: string }[] = [
  { id: 'forest', label: 'Green', background: '#06AC6A' },
  { id: 'jade', label: 'Light green', background: 'linear-gradient(145deg, #06AC6A 0%, #41C08D 100%)' },
  { id: 'slate', label: 'Blue', background: '#13A9E3' },
  { id: 'ocean', label: 'Deep blue', background: 'linear-gradient(145deg, #0B7098 0%, #13A9E3 100%)' },
  { id: 'teal', label: 'Green to blue', background: 'linear-gradient(145deg, #06AC6A 0%, #13A9E3 100%)' },
  { id: 'clay', label: 'Blue to green', background: 'linear-gradient(145deg, #13A9E3 0%, #06AC6A 100%)' },
  { id: 'indigo', label: 'Light blue', background: 'linear-gradient(145deg, #13A9E3 0%, #7FD0F1 100%)' },
  { id: 'stone', label: 'Pale green', background: 'linear-gradient(145deg, #06AC6A 0%, #7FD0F1 100%)' },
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
