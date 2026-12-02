"""Digital Club Premium subscription configuration.

The club sells exactly one paid plan: Digital Club Premium at TSh 10,000 per
semester. Pricing, semester dates and payment instructions are administrator
configuration stored in ``SystemSettings``; nothing here charges a card or
confirms a mobile money transfer. A member submission is only a *claim* until
an administrator verifies it.

Payment providers are not integrated yet. The methods exposed here are the
approved approaches (mobile money and manual payment); their instructions are
empty until an administrator writes them, and the UI must say so rather than
invent account numbers.
"""

from datetime import date, datetime

from app.models import SystemSettings
from app.time_utils import app_now_naive

PREMIUM_PLAN_ID = 'premium'
PREMIUM_PLAN_NAME = 'Digital Club Premium'
PREMIUM_PRICE_DEFAULT = 10000
PAYMENT_METHODS = (
    {'id': 'mobile_money', 'label': 'Mobile money'},
    {'id': 'manual', 'label': 'Manual payment'},
)
PAYMENT_METHOD_IDS = {method['id'] for method in PAYMENT_METHODS}

# The mobile-money channels the club may accept. Availability and the official
# Lipa Number are administrator configuration, never frontend constants.
PROVIDERS = (
    {'id': 'mixx', 'label': 'Mixx by Yas'},
    {'id': 'mpesa', 'label': 'M-Pesa'},
)
PROVIDER_IDS = {provider['id'] for provider in PROVIDERS}


def lipa_number():
    return _setting('premium_lipa_number', '') or ''


def lipa_name():
    return _setting('premium_lipa_name', '') or ''


def enabled_providers():
    """Configured channels only; an empty setting means none are advertised."""
    raw = _setting('premium_providers', '') or ''
    enabled = {part.strip().lower() for part in raw.split(',') if part.strip()}
    return [provider for provider in PROVIDERS if provider['id'] in enabled]


def provider_ids():
    return {provider['id'] for provider in enabled_providers()}


def provider_label(provider_id):
    for provider in PROVIDERS:
        if provider['id'] == provider_id:
            return provider['label']
    return provider_id or ''


def _setting(key, default=None):
    value = SystemSettings.get_setting(key, default)
    if value is None:
        return default
    return str(value).strip()


def _setting_bool(key, default=False):
    value = _setting(key)
    if value is None:
        return default
    return value.lower() in ('1', 'true', 'yes', 'on')


def _setting_date(key):
    value = _setting(key)
    if not value:
        return None
    try:
        return datetime.strptime(value, '%Y-%m-%d').date()
    except (TypeError, ValueError):
        return None


def premium_price():
    raw = _setting('premium_fee', str(PREMIUM_PRICE_DEFAULT))
    try:
        amount = int(float(raw))
    except (TypeError, ValueError):
        amount = PREMIUM_PRICE_DEFAULT
    return max(0, amount)


def current_semester(today=None):
    """The semester Premium currently covers.

    Administrators can set the label and both dates in Settings. Until they do,
    the semester is the calendar half-year containing today, which is stated
    plainly in the label rather than presented as an official club calendar.
    """
    today = today or app_now_naive().date()
    label = _setting('premium_semester_label')
    start = _setting_date('premium_semester_start')
    end = _setting_date('premium_semester_end')
    configured = bool(label and start and end and end > start)
    if not configured:
        if today.month <= 6:
            start = date(today.year, 1, 1)
            end = date(today.year, 6, 30)
            label = f'Semester 1 · {today.year}'
        else:
            start = date(today.year, 7, 1)
            end = date(today.year, 12, 31)
            label = f'Semester 2 · {today.year}'
    return {
        'label': label,
        'start': start.isoformat(),
        'end': end.isoformat(),
        'configured': configured,
    }


def payment_config():
    """Everything the member UI needs to explain the paid plan honestly."""
    semester = current_semester()
    mobile_instructions = _setting('premium_mobile_money_instructions', '') or ''
    manual_instructions = _setting('premium_manual_instructions', '') or ''
    instructions = {
        'mobile_money': mobile_instructions,
        'manual': manual_instructions,
    }
    return {
        'plan': {
            'id': PREMIUM_PLAN_ID,
            'name': PREMIUM_PLAN_NAME,
            'price': premium_price(),
            'currency': 'TZS',
            'billing_period': 'semester',
            'renewal': 'manual',
        },
        'semester': semester,
        'lipa': {
            'number': lipa_number(),
            'name': lipa_name(),
            'configured': bool(lipa_number()),
        },
        'providers': enabled_providers(),
        'methods': [
            {
                'id': method['id'],
                'label': method['label'],
                'instructions': instructions[method['id']],
                'configured': bool(instructions[method['id']]),
            }
            for method in PAYMENT_METHODS
        ],
        'proof_required': _setting_bool('premium_proof_required', False),
        'contact_email': _setting('club_email', ''),
        'contact_phone': _setting('club_phone', ''),
    }


def plan_for_member(member):
    """A server-derived plan: Premium only while a verified period is active."""
    active = member.get_membership_status() == 'valid'
    if active:
        return {
            'id': PREMIUM_PLAN_ID,
            'name': PREMIUM_PLAN_NAME,
            'tier': 'premium',
            'active': True,
        }
    return {'id': 'free', 'name': 'Free', 'tier': 'free', 'active': False}
