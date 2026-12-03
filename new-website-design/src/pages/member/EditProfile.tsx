import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, Plus, Save, ShieldCheck } from '../../components/ui/icons'
import { COURSES, YEARS } from '../../data/site'
import { api, ApiError } from '../../lib/api'
import { isPreviewPath } from '../../lib/previewData'
import type { ProfileCompletion, SelfProfile } from '../../lib/memberApi'
import { AVATAR_ICONS, AVATAR_THEMES, GENDER_OPTIONS, avatarBackground } from '../../lib/avatar'
import type { AvatarIcon, AvatarTheme, Gender, MemberAvatar } from '../../lib/avatar'
import { memberApi } from '../../lib/memberApi'
import { useMemberData } from '../../lib/useMemberData'
import { ErrorBlock, LoadingBlock } from '../../components/app/DataState'
import { PageHeader } from '../../components/app/primitives'
import { Alert, Avatar, Badge, Card, CardBody, CardHeader, Field, Input, Progress, Select, Textarea } from '../../components/ui'
import { Button } from '../../components/ui/button'
import { useToast } from '../../context/ToastContext'
import { useAuth } from '../../context/AuthContext'

type ProfileValues = {
  full_name: string
  title: string
  phone: string
  course: string
  year: string
  bio: string
  interests: string
  github: string
  linkedin: string
}

function fromList(value: string) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

const FIELD_KEYS: Record<string, keyof ProfileValues> = {
  full_name: 'full_name',
  title: 'title',
  phone: 'phone',
  course: 'course',
  year: 'year',
  bio: 'bio',
  github: 'github',
  linkedin: 'linkedin',
  areas_of_interest: 'interests',
}

const MAX_PHOTO_BYTES = 2 * 1024 * 1024
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export function EditProfile() {
  const { data, loading, error, reload } = useMemberData(
    () => Promise.all([memberApi.profile(), api.me()]).then(([profile, me]) => ({ profile, me })),
    [],
  )

  /* The public dashboard preview has no session and refuses every write. Say
     that plainly instead of asking the API for a profile that cannot exist. */
  if (isPreviewPath()) {
    return (
      <>
        <PageHeader title="Edit profile" breadcrumbs={[{ label: 'Member', to: '/member' }, { label: 'Profile', to: '/member/profile' }, { label: 'Edit' }]} />
        <Card>
          <CardBody className="space-y-3">
            <Alert tone="info" title="Editing needs a signed-in member">
              This is the demonstration preview: it has sample records and no account, so nothing here can be edited or
              saved. Sign in with your member account to load your own profile and update your photo.
            </Alert>
            <Link
              to="/auth/login?next=%2Fmember%2Fedit-profile"
              className="inline-flex h-9 items-center rounded-sm bg-brand-800 px-3 text-[0.8125rem] font-medium text-white hover:bg-brand-900"
            >
              Sign in to edit your profile
            </Link>
          </CardBody>
        </Card>
      </>
    )
  }

  if (loading && !data) {
    return (
      <>
        <PageHeader title="Edit profile" breadcrumbs={[{ label: 'Member', to: '/member' }, { label: 'Profile', to: '/member/profile' }, { label: 'Edit' }]} />
        <LoadingBlock rows={5} />
      </>
    )
  }

  if (error || !data) {
    return (
      <>
        <PageHeader title="Edit profile" breadcrumbs={[{ label: 'Member', to: '/member' }, { label: 'Profile', to: '/member/profile' }, { label: 'Edit' }]} />
        <ErrorBlock message={error ?? 'Your profile could not be loaded.'} onRetry={reload} />
      </>
    )
  }

  return (
    <EditProfileForm
      profile={data.profile}
      completion={data.me.profile_completion}
      onSaved={reload}
    />
  )
}

function EditProfileForm({
  profile,
  completion,
  onSaved,
}: {
  profile: SelfProfile
  completion: ProfileCompletion
  onSaved: () => void
}) {
  const navigate = useNavigate()
  const { push } = useToast()
  const { refresh } = useAuth()
  const fileInput = useRef<HTMLInputElement | null>(null)
  const [avatar, setAvatar] = useState(profile.avatar_url)
  const [pendingPhoto, setPendingPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [removeArmed, setRemoveArmed] = useState(false)
  const [visibility, setVisibility] = useState(profile.privacy.profile_visibility)
  const [savingVisibility, setSavingVisibility] = useState(false)
  const [gender, setGender] = useState<Gender>(profile.gender ?? 'rather_not_say')
  const [avatarIcon, setAvatarIcon] = useState<AvatarIcon | null>(profile.avatar_icon ?? null)
  const [avatarTheme, setAvatarTheme] = useState<AvatarTheme | null>(profile.avatar_theme ?? null)
  const [savingAppearance, setSavingAppearance] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ProfileValues>({
    defaultValues: {
      full_name: profile.full_name ?? '',
      title: profile.title ?? '',
      phone: profile.phone ?? '',
      course: profile.course ?? '',
      year: profile.year ?? '',
      bio: profile.bio ?? '',
      interests: profile.areas_of_interest.join(', '),
      github: profile.github ?? '',
      linkedin: profile.linkedin ?? '',
    },
  })

  useEffect(() => {
    if (!pendingPhoto) {
      setPhotoPreview(null)
      return
    }
    const url = URL.createObjectURL(pendingPhoto)
    setPhotoPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [pendingPhoto])

  function choosePhoto(file: File | null) {
    setPhotoError(null)
    setRemoveArmed(false)
    if (!file) return
    if (!PHOTO_TYPES.includes(file.type)) {
      setPhotoError('Choose a JPEG, PNG or WebP image.')
      if (fileInput.current) fileInput.current.value = ''
      return
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError('The image is larger than the 2 MB limit.')
      if (fileInput.current) fileInput.current.value = ''
      return
    }
    setPendingPhoto(file)
  }

  async function savePhoto() {
    if (!pendingPhoto) return
    setUploading(true)
    setPhotoError(null)
    try {
      const result = await memberApi.uploadAvatar(pendingPhoto)
      setAvatar(result.avatar_url)
      setPendingPhoto(null)
      push({ tone: 'success', title: 'Photo updated', description: 'Your profile and digital ID now use this image.' })
      // The upload is already committed. A failed identity refresh must not be
      // reported as a failed photo save.
      await refresh().catch(() => undefined)
      onSaved()
    } catch (err) {
      const fieldMessage = err instanceof ApiError ? err.details.avatar : undefined
      setPhotoError(fieldMessage ?? (err instanceof ApiError ? err.message : 'The image could not be uploaded.'))
      // The rejected bytes never become the photo; drop the preview so the
      // current avatar is visible again while the member picks another file.
      setPendingPhoto(null)
    } finally {
      setUploading(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  async function removePhoto() {
    setRemoving(true)
    setPhotoError(null)
    try {
      await memberApi.removeAvatar()
      setAvatar(null)
      setPendingPhoto(null)
      setRemoveArmed(false)
      push({ tone: 'success', title: 'Photo removed', description: 'Your selected icon or default avatar is shown again.' })
      await refresh().catch(() => undefined)
      onSaved()
    } catch (err) {
      setPhotoError(err instanceof ApiError ? err.details.avatar ?? err.message : 'The photo could not be removed.')
    } finally {
      setRemoving(false)
    }
  }

  async function saveVisibility() {
    setSavingVisibility(true)
    try {
      const privacy = await memberApi.updatePrivacy({ profile_visibility: visibility })
      setVisibility(privacy.profile_visibility)
      push({ tone: 'success', title: 'Profile visibility saved' })
      onSaved()
    } catch (err) {
      push({
        tone: 'error',
        title: 'Visibility not saved',
        description: err instanceof ApiError ? err.message : 'Check your connection and try again.',
      })
    } finally {
      setSavingVisibility(false)
    }
  }

  const appearancePreview: MemberAvatar = {
    kind: avatarIcon ? 'icon' : 'default',
    url: null,
    icon: avatarIcon,
    variant: gender === 'male' ? 'male' : gender === 'female' ? 'female' : 'neutral',
    theme: avatarTheme ?? profile.avatar.theme,
  }
  const currentAvatar: MemberAvatar | null = photoPreview
    ? { ...appearancePreview, kind: 'photo', url: photoPreview }
    : avatar
      ? { ...appearancePreview, kind: 'photo', url: avatar }
      : appearancePreview

  async function saveAppearance() {
    setSavingAppearance(true)
    try {
      const values = getValues()
      await memberApi.updateProfile({
        full_name: values.full_name,
        title: values.title || null,
        phone: values.phone,
        course: values.course,
        year: values.year,
        bio: values.bio || null,
        github: values.github || null,
        linkedin: values.linkedin || null,
        areas_of_interest: fromList(values.interests),
        gender,
        avatar_icon: avatarIcon,
        avatar_theme: avatarTheme,
      })
      push({
        tone: 'success',
        title: 'Avatar saved',
        description: avatarIcon
          ? 'Your chosen icon is active whenever you have no profile photo.'
          : 'Your gender-based default avatar is active again.',
      })
      await refresh().catch(() => undefined)
      onSaved()
    } catch (err) {
      push({
        tone: 'error',
        title: 'Avatar not saved',
        description: err instanceof ApiError ? err.message : 'Check your connection and try again.',
      })
    } finally {
      setSavingAppearance(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Edit profile"
        breadcrumbs={[{ label: 'Member', to: '/member' }, { label: 'Profile', to: '/member/profile' }, { label: 'Edit' }]}
        actions={
          <Link
            to="/member/profile"
            className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-ink-200 px-3 text-[0.75rem] text-ink-700 hover:bg-ink-50"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden /> View profile
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_300px] lg:items-start">
        <Card>
          <CardHeader title="Public profile" description="Fields marked as optional only affect profile completion, not access to your account." />
          <form
            onSubmit={handleSubmit(async (values) => {
              try {
                await memberApi.updateProfile({
                  full_name: values.full_name,
                  title: values.title || null,
                  phone: values.phone,
                  course: values.course,
                  year: values.year,
                  bio: values.bio || null,
                  github: values.github || null,
                  linkedin: values.linkedin || null,
                  areas_of_interest: fromList(values.interests),
                })
              } catch (err) {
                if (err instanceof ApiError) {
                  let matched = false
                  for (const [field, message] of Object.entries(err.details)) {
                    const key = FIELD_KEYS[field]
                    if (key) {
                      setError(key, { message })
                      matched = true
                    }
                  }
                  if (!matched) {
                    push({ tone: 'error', title: 'Profile not saved', description: err.message })
                  }
                  return
                }
                push({ tone: 'error', title: 'Profile not saved', description: 'Check your connection and try again.' })
                return
              }
              push({ tone: 'success', title: 'Profile saved', description: 'Your profile now uses these details.' })
              await refresh()
              onSaved()
              navigate('/member/profile')
            })}
            noValidate
          >
            <CardBody className="space-y-4">
              <div className="rounded-md border border-line bg-canvas/40 p-4">
                <div className="flex flex-wrap items-start gap-4">
                  <Avatar name={profile.full_name} avatar={currentAvatar} size="xl" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.8125rem] font-semibold text-ink-900">Profile photo</p>
                    <p className="mt-0.5 text-[0.6875rem] leading-5 text-ink-500">
                      JPEG, PNG or WebP up to 2 MB. It appears on your profile, teams, rankings and digital ID.
                    </p>
                    <input
                      ref={fileInput}
                      type="file"
                      accept={PHOTO_TYPES.join(',')}
                      className="sr-only"
                      id="profile-photo"
                      disabled={uploading || removing}
                      onChange={(event) => choosePhoto(event.target.files?.[0] ?? null)}
                    />
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        loading={uploading}
                        disabled={uploading || removing}
                        onClick={() => fileInput.current?.click()}
                        iconLeft={<Plus className="h-3.5 w-3.5" />}
                      >
                        {avatar || photoPreview ? 'Change photo' : 'Add photo'}
                      </Button>
                      {pendingPhoto ? (
                        <>
                          <Button type="button" size="sm" loading={uploading} onClick={() => void savePhoto()}>
                            Save photo
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={uploading}
                            onClick={() => {
                              setPendingPhoto(null)
                              setPhotoError(null)
                              if (fileInput.current) fileInput.current.value = ''
                            }}
                          >
                            Cancel
                          </Button>
                        </>
                      ) : null}
                      {avatar && !pendingPhoto ? (
                        removeArmed ? (
                          <>
                            <Button type="button" size="sm" variant="outline" loading={removing} onClick={() => void removePhoto()}>
                              Confirm remove
                            </Button>
                            <Button type="button" size="sm" variant="ghost" disabled={removing} onClick={() => setRemoveArmed(false)}>
                              Keep photo
                            </Button>
                          </>
                        ) : (
                          <Button type="button" size="sm" variant="ghost" disabled={uploading || removing} onClick={() => setRemoveArmed(true)}>
                            Remove photo
                          </Button>
                        )
                      ) : null}
                    </div>
                    {pendingPhoto ? (
                      <p role="status" className="mt-2 text-[0.6875rem] font-medium text-brand-800">
                        {uploading ? 'Uploading your photo...' : 'Preview ready. Save to apply it.'}
                      </p>
                    ) : null}
                    {photoError ? (
                      <p role="alert" className="mt-2 text-[0.6875rem] font-medium text-danger">
                        {photoError}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="rounded-md border border-line p-4">
                <div className="flex flex-wrap items-start gap-4">
                  <Avatar name={profile.full_name} avatar={appearancePreview} size="lg" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.8125rem] font-semibold text-ink-900">Profile appearance</p>
                    <p className="mt-0.5 text-[0.6875rem] leading-5 text-ink-500">
                      Choose how you appear when you have no profile photo. An uploaded photo always takes priority, and
                      changing this never deletes your photo.
                    </p>
                  </div>
                </div>

                <fieldset className="mt-4">
                  <legend className="text-[0.75rem] font-medium text-ink-700">Gender-based default</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      aria-pressed={!avatarIcon}
                      onClick={() => setAvatarIcon(null)}
                      className={`flex items-center gap-2 rounded-sm border px-2.5 py-1.5 text-[0.75rem] transition-colors ${
                        !avatarIcon ? 'border-brand-700 bg-brand-50 text-brand-900' : 'border-line text-ink-600 hover:bg-ink-50'
                      }`}
                    >
                      <Avatar name="Default avatar" avatar={{ ...appearancePreview, kind: 'default', icon: null }} size="xs" />
                      Default
                    </button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {GENDER_OPTIONS.map((option) => (
                      <label
                        key={option.value}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-sm border px-2.5 py-1.5 text-[0.75rem] ${
                          gender === option.value ? 'border-brand-700 bg-brand-50 text-brand-900' : 'border-line text-ink-600'
                        }`}
                      >
                        <input
                          type="radio"
                          name="profile-gender"
                          value={option.value}
                          checked={gender === option.value}
                          onChange={() => setGender(option.value)}
                          className="h-3.5 w-3.5 accent-brand-700"
                        />
                        {option.label}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="mt-4">
                  <legend className="text-[0.75rem] font-medium text-ink-700">Or choose an icon</legend>
                  <div className="mt-2 grid grid-cols-5 gap-2 sm:grid-cols-10">
                    {AVATAR_ICONS.map((option) => {
                      const active = avatarIcon === option.id
                      return (
                        <button
                          key={option.id}
                          type="button"
                          title={option.label}
                          aria-label={`${option.label} avatar`}
                          aria-pressed={active}
                          onClick={() => setAvatarIcon(option.id)}
                          className={`flex flex-col items-center gap-1 rounded-sm p-1.5 transition-colors ${
                            active ? 'bg-brand-50 ring-1 ring-inset ring-brand-700' : 'hover:bg-ink-50'
                          }`}
                        >
                          <Avatar
                            name={option.label}
                            avatar={{ ...appearancePreview, kind: 'icon', icon: option.id }}
                            size="sm"
                          />
                          <span className="w-full truncate text-center text-[0.5625rem] text-ink-500">{option.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </fieldset>

                <fieldset className="mt-4">
                  <legend className="text-[0.75rem] font-medium text-ink-700">Background</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {AVATAR_THEMES.map((theme) => {
                      const active = (avatarTheme ?? profile.avatar.theme) === theme.id
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          title={theme.label}
                          aria-label={`${theme.label} background`}
                          aria-pressed={active}
                          onClick={() => setAvatarTheme(theme.id)}
                          className={`h-7 w-7 rounded-full ring-offset-2 transition-shadow ${
                            active ? 'ring-2 ring-brand-700' : 'ring-1 ring-black/10 hover:ring-ink-300'
                          }`}
                          style={{ background: avatarBackground(theme.id) }}
                        />
                      )
                    })}
                  </div>
                  <p className="mt-2 text-[0.6875rem] text-ink-400">
                    Colours are limited to this curated palette so avatars stay legible in light and dark themes.
                  </p>
                </fieldset>

                <div className="mt-4 flex items-center justify-between gap-3">
                  {avatar && !avatarIcon ? (
                    <p className="text-[0.6875rem] text-ink-500">Your photo is active. This icon appears if you remove it.</p>
                  ) : avatar ? (
                    <p className="text-[0.6875rem] text-ink-500">Your photo stays saved and active until you remove it.</p>
                  ) : (
                    <span />
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    loading={savingAppearance}
                    disabled={savingAppearance}
                    onClick={() => void saveAppearance()}
                  >
                    Save appearance
                  </Button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" htmlFor="profile-name" required error={errors.full_name?.message}>
                  <Input
                    id="profile-name"
                    autoComplete="name"
                    aria-invalid={Boolean(errors.full_name)}
                    {...register('full_name', {
                      required: 'Enter your full name.',
                      minLength: { value: 2, message: 'Use at least 2 characters.' },
                      maxLength: { value: 100, message: 'Keep this under 100 characters.' },
                    })}
                  />
                </Field>
                <Field label="Email address" htmlFor="profile-email" hint="Contact an administrator to change your email.">
                  <Input id="profile-email" value={profile.email} readOnly disabled />
                </Field>
              </div>

              <Field label="Tagline" htmlFor="profile-title" hint="A short line shown under your name, e.g. Frontend developer." optional>
                <Input id="profile-title" placeholder="What do you work on?" maxLength={100} {...register('title')} />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Phone number" htmlFor="profile-phone" required error={errors.phone?.message}>
                  <Input
                    id="profile-phone"
                    type="tel"
                    autoComplete="tel"
                    aria-invalid={Boolean(errors.phone)}
                    {...register('phone', { required: 'Enter a phone number.', maxLength: { value: 20, message: 'Keep this under 20 characters.' } })}
                  />
                </Field>
                <Field label="Year of study" htmlFor="profile-year" required error={errors.year?.message}>
                  <Select id="profile-year" {...register('year', { required: 'Select your year of study.' })}>
                    <option value="">Select year</option>
                    {YEARS.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <Field label="Course" htmlFor="profile-course" required error={errors.course?.message}>
                <Select id="profile-course" {...register('course', { required: 'Select your course.' })}>
                  <option value="">Select course</option>
                  {COURSES.map((course) => (
                    <option key={course} value={course}>
                      {course}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field
                label="Biography"
                htmlFor="profile-bio"
                hint="Shown on your profile. Do not include contact details or private information."
                error={errors.bio?.message}
              >
                <Textarea
                  id="profile-bio"
                  rows={4}
                  maxLength={2000}
                  placeholder="What are you learning and building?"
                  {...register('bio', { maxLength: { value: 2000, message: 'Keep your bio under 2000 characters.' } })}
                />
              </Field>

              <Field
                label="Areas of interest"
                htmlFor="profile-interests"
                hint="Separate interests with commas."
              >
                <Input id="profile-interests" placeholder="Web Development, UI/UX Design" {...register('interests')} />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="GitHub" htmlFor="profile-github" optional hint="Profile path or URL.">
                  <Input id="profile-github" placeholder="github.com/username" {...register('github', { maxLength: { value: 200, message: 'Keep this under 200 characters.' } })} />
                </Field>
                <Field label="LinkedIn" htmlFor="profile-linkedin" optional hint="Profile path or URL.">
                  <Input id="profile-linkedin" placeholder="linkedin.com/in/username" {...register('linkedin', { maxLength: { value: 200, message: 'Keep this under 200 characters.' } })} />
                </Field>
              </div>

              <Alert tone="info" title="What other members see">
                Your name, tagline, biography, interests and links follow the visibility rules in Privacy. Email, phone and member
                ID are never published.
              </Alert>
            </CardBody>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3.5">
              <Link to="/member/profile" className="inline-flex items-center gap-1.5 text-[0.75rem] text-ink-500 hover:text-brand-800">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                Back to profile
              </Link>
              <Button type="submit" loading={isSubmitting} iconLeft={<Save className="h-4 w-4" />}>
                Save changes
              </Button>
            </div>
          </form>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardBody>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[0.8125rem] font-semibold text-ink-900">Profile completion</p>
                <Badge tone="outline">{completion.percent}%</Badge>
              </div>
              <div className="mt-2">
                <Progress value={completion.percent} />
              </div>
              <p className="mt-2 text-[0.75rem] leading-5 text-ink-500">
                {completion.missing_fields.length
                  ? `Still needed: ${completion.missing_fields.join(', ')}.`
                  : 'Every required field is filled in.'}
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-3">
              <p className="text-[0.8125rem] font-semibold text-ink-900">Profile visibility</p>
              <Field label="Who can open your profile" htmlFor="profile-visibility">
                <Select
                  id="profile-visibility"
                  value={visibility}
                  disabled={savingVisibility}
                  onChange={(event) => setVisibility(event.target.value as 'public' | 'private')}
                >
                  <option value="public">Public — anyone with the link</option>
                  <option value="private">Private — approved followers only</option>
                </Select>
              </Field>
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={savingVisibility}
                disabled={savingVisibility || visibility === profile.privacy.profile_visibility}
                onClick={() => void saveVisibility()}
              >
                Save visibility
              </Button>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <p className="inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-ink-900">
                <ShieldCheck className="h-4 w-4 text-brand-700" aria-hidden /> Privacy
              </p>
              <p className="mt-1 text-[0.75rem] leading-5 text-ink-500">
                Choose whether your profile is public or private and which sections approved followers can see.
              </p>
              <Link to="/member/profile?tab=privacy" className="mt-2 inline-block text-[0.75rem] font-semibold text-brand-800 hover:underline">
                Manage privacy settings
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <p className="text-[0.8125rem] font-semibold text-ink-900">Why this matters</p>
              <ul className="mt-2 space-y-2 text-[0.75rem] leading-5 text-ink-500">
                <li>Your course and phone are required before accessing the dashboard.</li>
                <li>Competition eligibility can depend on your year of study.</li>
                <li>Your member ID and membership status cannot be edited here.</li>
              </ul>
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  )
}

export default EditProfile
