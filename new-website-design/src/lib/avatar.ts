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

/** Restrained solid and two-tone backgrounds; all keep white art legible. */
export const AVATAR_THEMES: { id: AvatarTheme; label: string; background: string }[] = [
  { id: 'forest', label: 'Forest', background: 'linear-gradient(145deg, #14532d 0%, #166534 100%)' },
  { id: 'jade', label: 'Jade', background: 'linear-gradient(145deg, #047857 0%, #10b981 100%)' },
  { id: 'slate', label: 'Slate', background: '#334155' },
  { id: 'ocean', label: 'Ocean', background: 'linear-gradient(145deg, #0c4a6e 0%, #0369a1 100%)' },
  { id: 'teal', label: 'Teal', background: 'linear-gradient(145deg, #115e59 0%, #0f766e 100%)' },
  { id: 'clay', label: 'Clay', background: '#7c2d12' },
  { id: 'indigo', label: 'Indigo', background: 'linear-gradient(145deg, #1e3a8a 0%, #1d4ed8 100%)' },
  { id: 'stone', label: 'Stone', background: 'linear-gradient(145deg, #44403c 0%, #57534e 100%)' },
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
