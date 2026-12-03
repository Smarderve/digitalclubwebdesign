# Signup Experience Redesign — Phase 1 Audit

**Date:** 2026-12-03  
**Scope:** KIUT Digital Club registration flow (backend + Jinja admin + React SPA).  
**Goal:** make signup shorter, cleaner, easier, and more professional — without removing backend-required functionality or changing account activation rules.

---

## 1. What the backend actually requires (single source of truth)

The backend contract is defined by `create_student_account` in `app/services/accounts.py` and the JSON endpoint `POST /api/v1/auth/register` in `app/api/accounts.py`. Both validate the same way. The HTML form `GET/POST /auth/register` (Jinja) reaches the same service.

### Required to create the account (backend enforces, non-negotiable)
| Field | Required | Validation | Why |
|---|---|---|---|
| `email` | Yes | Valid email + unique (409 `EMAIL_IN_USE`) | Sign-in identifier. |
| `password` | Yes | Minimum `MIN_PASSWORD_LENGTH` = 8 characters | Auth credential. |
| `full_name` | Yes | Non-empty, normalized | Member display name. |
| `phone` | Yes | Non-empty | Contact / notifications. |
| `course` | Yes | Must be in `ALLOWED_COURSES` | Enrollment record. |
| `year` | Yes | Must be in `ALLOWED_YEARS` | Enrollment record. |

### Confirm password
- Not sent to the backend. Validated client- and server-side only as a match against `password`. It is required by the form for safety.

### Optional (backend accepts blank/omits)
| Field | Required | Effect of leaving it blank | Notes |
|---|---|---|---|
| `gender` | **No** | Stored as `None`; default avatar variant becomes **neutral** | Determines the initial default avatar only (`male`/`female`/`neutral`). Never exposed publicly. Not required to create the account. |

The JSON endpoint reads `gender = payload.get('gender')` and only normalizes it when present, so omitting or sending an empty value is explicitly supported and maps to `None` → neutral default avatar via `default_avatar_variant`.

### Human verification
- **Turnstile** is required on both the HTML form and the JSON endpoint. It is a submission gate, not profile data. If it is not configured, registration is refused (existing behavior). This must be preserved.

### Not needed at registration (no user input)
- **Username** — derived from the email local part by `username_for_user`; there is no separate username field or column.
- **Profile photo, avatar icon, avatar theme, biography** — all belong to the profile editor, not registration.

---

## 2. Field categorization

### A. Essential account creation (collect now)
1. Full name
2. Email address
3. Password
4. Confirm password

### B. Backend-required but not profile customization (collect now — do not remove)
These are enrollment/contact fields the backend will reject without. They are **not** optional profile embellishments, so removing them would break registration. The request explicitly says not to remove backend-required fields without addressing their requirements; these are addressed by keeping them.
5. Phone number
6. Course
7. Year of study

### C. Optional profile information — move to Edit Profile (do NOT collect now)
Already excluded from the current form; confirm they stay out.
8. Profile photograph
9. Avatar icon selection
10. Avatar background/theme selection
11. Biography

### D. Keep in signup, but compact and unobtrusive
12. **Gender** — optional; drives the initial default avatar; not publicly exposed; not mandatory. Keep it because it sets a sensible first avatar, but present it as a small, clearly-optional field with no preselection. If skipped, the neutral default avatar is used.

---

## 3. Current state

### HTML/Jinja form (`app/templates/auth/register.html`)
Already a compact single-column form:
- Full name, email, phone, course + year (side by side on wider screens), gender (select with **no required star** and a hint that it is optional and only affects the default avatar), password (with visibility toggle and the note "At least 8 characters."), confirm password, Turnstile, Create account, and a "Sign in" footer.
- Gender is already optional here; the backend route passes `gender or None`.
- This form already matches the requested shape closely. It does not need restructuring.

### React SPA form (`new-website-design/src/pages/auth/Register.tsx`)
Same 8 fields + Turnstile, powered by `react-hook-form`, posting JSON to `/api/v1/auth/register`:
- **Gender is marked required** in react-hook-form (`required: 'Choose Male, Female or Rather not say.'`). This is the one mismatch with the backend, which accepts a blank gender and uses the neutral default avatar.
- Password shows a 4-bar heuristic strength meter (length, uppercase, digit, symbol) plus the line "Strength: … Use a mix of letters, numbers and symbols." The meter is informational — only `minLength: 8` is enforced. The line is slightly heavier than the requested "requirements shown without excessive explanatory text."
- Otherwise already compact, single-column, with clear labels, `h-10` inputs, password visibility toggle, inline validation, server-error mapping (`EMAIL_IN_USE` → email field; other field errors → mapped; else a top alert), Turnstile gate, loading state, and post-registration navigation to `/auth/login` carrying `registeredEmail`.

### Auth contract (SPA)
- `AuthContext.register` type currently requires `gender: Gender` (non-empty).
- `api.register` type currently requires `gender: 'male' | 'female' | 'rather_not_say'` (non-empty).
- Both need to widen to accept a blank gender so the form can submit it and the backend can store `None`.

### Profile editor (post-registration customization)
- `EditProfile.tsx` + `memberApi.updateProfile` already handle: full name, title, phone, course, year, bio, interests, github, linkedin, **gender**, **avatar_icon**, **avatar_theme**.
- `memberApi.uploadAvatar` / `removeAvatar` handle profile photos.
- So all Category C items are available after registration, natively.

---

## 4. Decision: what stays, what moves, what changes

### Stays in the signup form
- Full name, email, password, confirm password (essential).
- Phone, course, year (backend-required; not profile customization).
- Gender (optional; kept because it sets the initial default avatar; made unobtrusive).
- Turnstile (submission gate; not profile data).

### Does NOT move (already absent from the form)
- Profile photo, avatar icon, avatar theme, biography — already only in the profile editor. No fields to remove.

### Changes
1. **Make gender genuinely optional in the SPA form.** Remove the react-hook-form `required` rule, render it with the `optional` tag and a short hint, and allow it to be blank. A blank value posts as an empty string; the backend normalizes it to `None` and the neutral default avatar is used.
2. **Widen the auth contract types** — `AuthContext.register` and `api.register` both accept `gender: Gender | ''` so a blank selection is type-sound.
3. **Tighten the password guidance.** Keep the compact strength meter as a non-blocking indicator, but shorten the copy to one requirement line: "At least 8 characters." No long explanatory paragraph.
4. **Minor visual compactness.** Keep the single-column layout, clear labels, `h-10` inputs, password toggle, inline validation, full-width primary action, and sign-in link. Slightly reduce spacing so the form is easier to scan on a normal laptop without excessive scroll.
5. **Do not touch the Jinja form.** It already matches the target and remains the canonical server-rendered registration surface.

### Explicitly out of scope
- No new approval or activation rules.
- No new backend fields or validation rules.
- No profile photo/avatar/biography forced into signup.
- No double-sided login/signup layout, no large marketing section, no decorative eyebrow labels, no unnecessary cards around fields, no excessive borders/separators, no oversized headings, no unnecessary illustrations.
- Login page is not redesigned.
- No multi-step wizard — one short form is preferred, because the only optional-in-signup field is gender, which is already compact.

---

## 5. Verification plan (Phase 2)

### Functional
- Valid registration (all required fields + Turnstile) → account created → navigates to `/auth/login` with `registeredEmail`.
- Invalid email (pattern + backend) → inline email error.
- Duplicate email → `EMAIL_IN_USE` mapped to the email field.
- Invalid password (< 8 characters) → inline password error.
- Password mismatch → inline confirm-password error.
- Missing required fields (full name, phone, course, year, password) → inline errors.
- Gender omitted (blank) → submits with empty gender → backend stores `None` → member gets the neutral default avatar.
- Each gender selection (male / female / rather not say) → stored; default avatar variant reflects it.
- Registration followed by optional profile customization in the profile editor (photo, avatar icon/theme, bio, gender change) → works via the existing profile editor and `memberApi`.

### Contract + type
- `AuthContext.register` and `api.register` accept `gender: Gender | ''`; a blank gender posts cleanly and the backend normalizes to `None`.

### Visual / responsive
- Inspect at 320, 360, 390, 414, 768, 1024, 1366+ px: form stays compact, single-column, readable, with no excessive scroll on a normal laptop and reasonable mobile behavior.
- Preserve branding: Inter typography, green accent from the project tokens, light identity, and the existing `AuthLayout`/`AuthHeading`/`AuthLogo` shell.

### Backend integrity
- No change to `create_student_account`, `normalize_gender`, `default_avatar_variant`, Turnstile, or activation rules — all existing behavior preserved.
- Full registration lifecycle (create → sign in → edit profile) still works end to end.
