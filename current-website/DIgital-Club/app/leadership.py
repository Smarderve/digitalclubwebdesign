"""Leadership positions and their granular permissions.

The club's real positions live here rather than in the legacy ``admin`` /
``student`` column. An appointment resolves to a permission set; routes check a
permission, not a role name, so a Treasurer cannot create a course simply
because they can open the console.

Bootstrap rule: an ``admin`` account with no leadership appointment keeps the
existing full access, so the running site is not locked out before the first
appointment exists. As soon as an account has an active appointment, its
permissions come from the position below.
"""

import json
from functools import wraps

from flask_login import current_user

from app import db
from app.models import LeadershipAppointment, AuditEvent

POSITIONS = {
    'chairperson': {
        'label': 'Chairperson',
        'permissions': 'ALL',
    },
    'vice_chairperson': {
        'label': 'Vice Chairperson',
        'permissions': 'ALL',
    },
    'secretary': {
        'label': 'Secretary',
        'permissions': {
            'members.view', 'finance.view', 'finance.transactions.view',
            'finance.reports.view', 'courses.view', 'quizzes.view',
            'competitions.view', 'projects.view', 'content.gallery.manage',
            'content.announcements.manage', 'content.news.manage',
            'content.events.manage', 'reports.view', 'admin.accounts.view',
            'system.settings.view', 'judging.assignments.view',
        },
    },
    'treasurer': {
        'label': 'Treasurer',
        'permissions': {
            'members.view', 'members.manage',
            'finance.view', 'finance.transactions.create', 'finance.transactions.view',
            'finance.transactions.correct', 'finance.payments.review',
            'finance.payments.approve', 'finance.payments.reject',
            'finance.disputes.manage', 'finance.reports.view',
            'system.settings.view', 'reports.view',
        },
    },
    'project_manager': {
        'label': 'Project Manager',
        'permissions': {
            'members.view', 'courses.view', 'courses.create', 'courses.update',
            'courses.delete', 'quizzes.view', 'quizzes.create', 'quizzes.update',
            'quizzes.delete', 'competitions.view', 'competitions.create',
            'competitions.update', 'competitions.delete',
            'competitions.submissions.review', 'competitions.assign_judges',
            'competitions.results.manage', 'projects.view', 'projects.create',
            'projects.update', 'projects.delete', 'reports.view',
            'judging.assignments.view',
        },
    },
    'communication_branding': {
        'label': 'Communication and Branding',
        'permissions': {
            'members.view', 'content.gallery.manage', 'content.announcements.manage',
            'content.news.manage', 'content.events.manage', 'reports.view',
        },
    },
    'coordination_officer': {
        'label': 'Coordination Officer',
        'permissions': {
            'members.view', 'projects.view', 'competitions.view',
            'content.events.manage', 'judging.assignments.view',
        },
    },
    'event_planner': {
        'label': 'Event Planner',
        'permissions': {'members.view', 'content.events.manage', 'reports.view'},
    },
}

# Every permission the platform knows about, used for the "ALL" positions and
# for validating appointment requests.
ALL_PERMISSIONS = {
    'members.view', 'members.manage',
    'finance.view', 'finance.transactions.create', 'finance.transactions.view',
    'finance.transactions.correct', 'finance.payments.review',
    'finance.payments.approve', 'finance.payments.reject',
    'finance.disputes.manage', 'finance.reports.view', 'finance.settings.manage',
    'courses.view', 'courses.create', 'courses.update', 'courses.delete',
    'quizzes.view', 'quizzes.create', 'quizzes.update', 'quizzes.delete',
    'competitions.view', 'competitions.create', 'competitions.update',
    'competitions.delete', 'competitions.submissions.review',
    'competitions.assign_judges', 'competitions.results.manage',
    'projects.view', 'projects.create', 'projects.update', 'projects.delete',
    'content.gallery.manage', 'content.announcements.manage',
    'content.news.manage', 'content.events.manage',
    'reports.view', 'admin.accounts.view', 'admin.accounts.manage',
    'admin.roles.manage', 'system.settings.view', 'system.settings.manage',
    'judging.assignments.view', 'judging.assignments.accept',
    'judging.evaluations.create', 'judging.evaluations.update',
}

for _position in POSITIONS.values():
    if _position['permissions'] == 'ALL':
        _position['permissions'] = frozenset(ALL_PERMISSIONS)
    else:
        _position['permissions'] = frozenset(_position['permissions'])


def position_label(position):
    entry = POSITIONS.get(position)
    return entry['label'] if entry else position


def active_appointment(user):
    if user is None or not getattr(user, 'is_authenticated', False):
        return None
    return (
        LeadershipAppointment.query
        .filter_by(user_id=user.id, status='active')
        .order_by(LeadershipAppointment.id.desc())
        .first()
    )


def is_bootstrap_admin(user):
    """An existing ``admin`` account with no appointment keeps legacy access."""
    return (
        user is not None
        and getattr(user, 'is_authenticated', False)
        and getattr(user, 'role', None) == 'admin'
        and active_appointment(user) is None
    )


def permissions_for(user):
    if user is None or not getattr(user, 'is_authenticated', False):
        return frozenset()
    appointment = active_appointment(user)
    if appointment is not None:
        return POSITIONS.get(appointment.position, {}).get('permissions', frozenset())
    if is_bootstrap_admin(user):
        return frozenset(ALL_PERMISSIONS)
    return frozenset()


def has_permission(user, permission):
    return permission in permissions_for(user)


def can_manage_leadership(user):
    appointment = active_appointment(user)
    if appointment is not None:
        return appointment.position in ('chairperson', 'vice_chairperson')
    return is_bootstrap_admin(user)


def record_audit(action, entity_type, entity_id=None, *, actor=None, before=None,
                 after=None, reason=None):
    """Append one audit row in the caller's transaction.

    The caller commits; a failed action therefore leaves no audit record and a
    committed action always carries one.
    """
    actor = actor or (current_user if getattr(current_user, 'is_authenticated', False) else None)
    appointment = active_appointment(actor) if actor else None
    before = json.dumps(before) if isinstance(before, (dict, list)) else before
    after = json.dumps(after) if isinstance(after, (dict, list)) else after
    event = AuditEvent(
        actor_id=getattr(actor, 'id', None),
        actor_position=appointment.position if appointment else None,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        before_json=before,
        after_json=after,
        reason=reason,
    )
    db.session.add(event)
    return event


def api_permission_required(permission):
    """Deny by default at the API layer; hides nothing but the button."""
    def decorator(view):
        @wraps(view)
        def wrapper(*args, **kwargs):
            from app.api.responses import error

            if not current_user.is_authenticated:
                return error('AUTH_REQUIRED', 'Authentication is required.', 401)
            if not getattr(current_user, 'is_active_account', True):
                return error('ACCOUNT_INACTIVE', 'This account is not active.', 403)
            if not has_permission(current_user, permission):
                return error(
                    'FORBIDDEN',
                    'You do not have permission to perform this action.',
                    403,
                )
            return view(*args, **kwargs)

        return wrapper

    return decorator
