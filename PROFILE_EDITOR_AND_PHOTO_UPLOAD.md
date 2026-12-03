# Member profile editor and photo upload

## Why the page showed the demo message

`EditProfile` loads `GET /member/profile` and `GET /me` together. The public
dashboard preview at `/preview/member/*` answers every request from
`previewData.ts` instead of the server: `/me` deliberately reports “no session”
and all writes are refused. The page therefore rejected with the preview
explanation and `ErrorBlock` rendered “We couldn't load this information”.

That state is now handled explicitly. `/preview/member/edit-profile` shows a
“Editing needs a signed-in member” card with a sign-in link; it no longer asks
for a profile that cannot exist, and it never renders the form with sample
records. A signed-in member on `/member/edit-profile` always calls the real API
and never sees preview data.

## Real loading and saving

- `GET /api/v1/me` — identity, capabilities and profile completion.
- `GET /api/v1/member/profile` — the signed-in member only. The member is
  resolved from `current_user.member`; no member id is accepted, so another
  member's editable record cannot be requested.
- `PATCH /api/v1/member/profile` — full name, tagline, phone, course, year,
  biography, GitHub, LinkedIn and areas of interest, validated by the existing
  endpoint (`is_allowed_course`, `is_allowed_year`, length limits).
- `PUT /api/v1/member/profile/privacy` — the public/private profile visibility
  is editable from the sidebar; only `profile_visibility` is sent, so the other
  privacy sections keep their values.
- Field errors from the backend are mapped to the matching inputs; other errors
  stay in the form as a toast. The form keeps entered values after a failed save,
  disables duplicate submission while saving, and only shows success after the
  server confirms the request.

## Photo upload

`POST /api/v1/member/profile/avatar` (multipart field `avatar`) and
`DELETE /api/v1/member/profile/avatar` are self-only endpoints.

The editor now supports: current photo, choose/change, local preview before
saving, cancel, save with a visible upload state, replace, and a two-step remove.
A rejected upload clears the temporary preview so the stored photo is visible
again while another file is chosen.

Backend validation (`_store_avatar`):

- Declared extension must be PNG, JPG/JPEG or WebP, but the bytes decide the
  real format: Pillow verifies and reopens the image and only JPEG, PNG and WebP
  are accepted.
- Maximum 2 MB (body is read with a hard cap), minimum 64×64, maximum
  6000×6000; decode errors, bad checksums, decompression bombs and unknown
  formats return a field error instead of a 500.
- EXIF orientation is applied and the image is re-encoded, which strips
  metadata and embedded payloads.
- Storage name is generated (`<user id>_<random hex>.<format>`) inside
  `app/static/uploads/profiles`; the original filename never becomes a path.
- Removal only deletes a bare filename inside the profiles directory; legacy
  URLs or nested paths are left untouched.

### Correct public URL

Member photographs are stored as bare filenames in `uploads/profiles`, while the
generic media helper resolved `uploads/<name>`. That produced broken image URLs
in the SPA. `app/api/serializers.py:profile_avatar_url` now resolves member
photos to `/static/uploads/profiles/<name>` and is used by the member, public,
admin and social APIs. Because every upload gets a new random filename, no
browser cache can keep serving the previous photograph.

## Verification performed

- `tests.test_profile_avatar`: 10 tests — valid PNG, WebP, disguised file
  rejected by content, path-like filename ignored, oversized (413), small image,
  signed-out upload (401), removal deletes the file, profile update persists,
  invalid course rejected.
- Combined backend run with event/reconciliation suites: 35 tests, OK.
- `npx tsc -b --noEmit` and `npx vite build`: pass.
- Browser with a real signed-in member (local Flask + Vite): profile and photo
  section loaded real data; a generated PNG previewed, uploaded and appeared at
  `/static/uploads/profiles/...`; biography saved and survived reload; a text
  file named `.png` was rejected with “That file is not a readable image.” while
  unsaved tagline text stayed in the form; remove cleared the database value and
  file; public member API/page returned the new photo and bio; preview route
  shows the explicit sign-in notice. At 390 px wide the page had no horizontal
  overflow and the photo action remained usable.

## Limitations

- No crop/rotate editor: the uploaded image is oriented and re-encoded, not
  interactively cropped.
- GIF is no longer accepted for profile photos (JPEG/PNG/WebP only, as
  requested); existing GIF profile images still display.
- Digital ID regeneration after an upload is best-effort and never fails the
  photo save; a failed regeneration is logged.
- The demo preview remains read-only by design and now says so instead of
  presenting a broken editor.

## Default avatars, gender selection and profile icons

Members never see initials as a fallback. The API resolves one avatar
descriptor and every surface renders it through the shared `Avatar` component:

1. uploaded photograph (`profile_image`);
2. the member's chosen icon (`avatar_icon`);
3. the gender-based default (`male` / `female`);
4. the neutral default (no gender, "Rather not say", or unknown).

The descriptor looks like
`{kind: 'photo'|'icon'|'default', url, icon, variant, theme}`. `gender` itself is
only returned in the member's own profile, never in public or social payloads.

### Data model

`member` gained three nullable columns (migration
`i20261203120000_member_avatar_identity`):

- `gender` — `male`, `female`, `rather_not_say` or null;
- `avatar_icon` — one of ten curated icon ids or null;
- `avatar_theme` — one of eight curated palette ids or null.

`PATCH /api/v1/member/profile` accepts `gender`, `avatar_icon` and
`avatar_theme`. Each is changed only when the request includes it, so unrelated
profile edits never reset an avatar. Invalid ids and colours return `422`.
Passing `avatar_icon: null` restores the gender-based default. Selecting an icon
does not touch the uploaded photo; removing the photo reveals the icon again.

Registration (`POST /api/v1/auth/register` and the HTML `/register` form)
accepts `gender` and stores it on the member. The SPA and Jinja forms both
require a choice, with "Rather not say" preselected nowhere.

### Theme stability

With no explicit palette, the API derives a stable theme from the member row
id. Colours are never random per render. The curated palette is forest, jade,
slate, ocean, teal, clay, indigo and stone; icons are one flat SVG family
(developer, geometric, line, minimal, circuit, analyst, builder, creator,
mentor, community).

### Tests

`tests.test_profile_avatar` covers gender defaults, icon priority, photo
priority and removal, stable themes, persistence across unrelated edits,
restoring the default, invalid icon/theme/gender rejection, and registration
gender validation.
