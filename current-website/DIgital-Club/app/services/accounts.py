"""Account lifecycle rules shared by ``auth_bp`` and the JSON API.

The HTML pages and ``/api/v1`` must make the same decisions about who may sign
in and how a student account is created. Those rules live here, once, so the two
surfaces cannot drift apart.
"""

import re

from sqlalchemy import func

from app import db
from app.member_requirements import (
    ALLOWED_COURSES,
    ALLOWED_YEARS,
    is_allowed_course,
    is_allowed_year,
)
from app.models import Member, User
from app.services.avatars import normalize_gender

EMAIL_PATTERN = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')
MIN_PASSWORD_LENGTH = 8


class AccountError(Exception):
    """A rule violation that both surfaces can report.

    ``field`` names the offending input when the failure belongs to one field,
    so the API can return it in ``error.details`` and the HTML page can flash it.
    """

    def __init__(self, message, field=None, code='VALIDATION_ERROR'):
        super().__init__(message)
        self.message = message
        self.field = field
        self.code = code


def normalize_name(value):
    """Title-case a full name, keeping the existing HTML behaviour."""
    parts = [part for part in (value or '').strip().split() if part]
    return ' '.join([part[:1].upper() + part[1:].lower() for part in parts])


def find_user_by_email(email):
    """Look up a user case-insensitively; registration stores lowercase."""
    value = (email or '').strip()
    if not value:
        return None
    return User.query.filter(func.lower(User.email) == value.lower()).first()


def username_for_user(user):
    """The account's username: the local part of its email address.

    The schema has no separate username column, and this task must not invent a
    second identity store. A sign-in username is therefore the part before
    ``@`` (for example ``demo.admin``), matched case-insensitively by
    :func:`find_user_by_username`.
    """
    if user is None:
        return ''
    return (getattr(user, 'email', '') or '').split('@')[0].strip().lower()


def _escape_like(value):
    """Escape LIKE wildcards so a username cannot widen the email query."""
    return value.replace('\\', '\\\\').replace('%', '\\%').replace('_', '\\_')


def find_user_by_username(username):
    """Resolve a username to exactly one user, or ``None``.

    A local part is only unique within one domain, so two accounts could share
    ``alice`` on different domains. Sign-in must never guess: an ambiguous match
    is refused just like an unknown username, and both produce the same generic
    credential error.
    """
    value = (username or '').strip()
    if not value or '@' in value:
        return None
    pattern = f'{_escape_like(value.lower())}@%'
    rows = User.query.filter(
        func.lower(User.email).like(pattern, escape='\\')
    ).all()
    matches = [
        user for user in rows
        if username_for_user(user) == value.lower()
    ]
    if len(matches) != 1:
        return None
    return matches[0]


def find_user_by_identifier(identifier):
    """Look up the single login identifier, whether email or username."""
    value = (identifier or '').strip()
    if not value:
        return None
    if '@' in value:
        return find_user_by_email(value)
    return find_user_by_username(value)


def login_block(user):
    """Return the reason this user may not sign in, or ``None`` when allowed.

    Registration activates an account immediately, so there is no approval
    gate. Only a deactivated account is refused. The legacy ``is_approved``
    column is no longer consulted for sign-in: accounts created before this
    change stay usable even if that flag was never set.
    """
    if not user:
        return 'INVALID_CREDENTIALS'
    if not getattr(user, 'is_active_account', True):
        return 'ACCOUNT_INACTIVE'
    return None


def ensure_member_profile(user):
    """Give an administrator a member profile for the member dashboard view.

    Administrators are not converted into members: ``user.role`` stays
    ``admin``. The member dashboard, however, is built around a ``Member`` row,
    so an administrator who wants to use that dashboard needs a private profile
    that the member API can resolve. This is deliberately idempotent and only
    available to administrators through the API route that calls it.

    The profile starts private and non-discoverable, so switching dashboards
    does not add an administrator to the public member directory. A demo seed
    can replace these sparse fields with realistic sample values.
    """
    member = getattr(user, 'member', None)
    if member is not None:
        return member
    if getattr(user, 'role', None) != 'admin':
        return None

    local_part = (user.email or '').split('@')[0]
    display_name = normalize_name(local_part.replace('.', ' ').replace('_', ' ').replace('-', ' '))
    member = Member(
        user_id=user.id,
        full_name=display_name or 'Club Administrator',
        status='student',
        profile_visibility='private',
        discoverable=False,
    )
    db.session.add(member)
    db.session.flush()
    member.generate_member_id()
    db.session.commit()
    return member


def create_student_account(*, email, password, full_name, phone, course, year, gender=None):
    """Create a ``User`` + ``Member`` pair and commit.

    Validation is deliberately explicit rather than trusting the caller: both
    the HTML form and the JSON API reach this function with request data.
    The account is active and approved on creation, so the student can sign in
    immediately; an administrator can deactivate it afterwards. Returns the
    created ``User``.
    """
    email = (email or '').strip().lower()
    full_name = (full_name or '').strip()
    phone = (phone or '').strip()
    course = (course or '').strip()
    year = (year or '').strip()

    try:
        gender = normalize_gender(gender)
    except ValueError as exc:
        raise AccountError(str(exc), 'gender')

    if not all([email, password, full_name, phone, course, year]):
        raise AccountError('Please fill in all required fields.', 'form')
    if not EMAIL_PATTERN.match(email):
        raise AccountError('Enter a valid email address.', 'email')
    if len(password) < MIN_PASSWORD_LENGTH:
        raise AccountError(
            'Use a password of at least %d characters.' % MIN_PASSWORD_LENGTH, 'password'
        )
    if not is_allowed_course(course):
        raise AccountError('Please select a valid course from the list.', 'course')
    if not is_allowed_year(year):
        raise AccountError('Please select a valid year from the list.', 'year')
    if find_user_by_email(email):
        raise AccountError('Email already registered.', 'email', code='EMAIL_IN_USE')

    user = User(email=email, role='student', is_approved=True)
    user.set_password(password)
    db.session.add(user)
    db.session.flush()

    member = Member(
        user_id=user.id,
        full_name=normalize_name(full_name),
        phone=phone,
        course=course,
        year=year,
        gender=gender,
    )
    db.session.add(member)
    db.session.commit()

    return user


def account_status(user):
    """The status the client renders: ``approved`` or ``inactive``.

    Approval is no longer a precondition for sign-in, so an active account is
    reported as approved regardless of the legacy ``is_approved`` flag.
    """
    if not getattr(user, 'is_active_account', True):
        return 'inactive'
    return 'approved'


__all__ = [
    'ALLOWED_COURSES',
    'ALLOWED_YEARS',
    'MIN_PASSWORD_LENGTH',
    'AccountError',
    'account_status',
    'create_student_account',
    'ensure_member_profile',
    'find_user_by_email',
    'find_user_by_identifier',
    'find_user_by_username',
    'login_block',
    'normalize_name',
    'username_for_user',
]
