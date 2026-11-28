"""Clock helpers for the app.

Convention: every DateTime column is stored naive, and the column's frame is
fixed by whoever writes it.

* Window/schedule columns that a person types into a ``datetime-local`` form
  are naive **application-local** time: quiz ``scheduled_start_at``,
  competition ``starts_at``/``ends_at``/``assessment_date``, event
  ``event_date``, election windows, session dates. Compare them with
  :func:`app_now_naive`.
* Audit columns that default to ``datetime.utcnow`` are naive **UTC**:
  ``created_at``, ``updated_at``, ``read_at``, ``cast_at`` and the record
  stamps written next to them. Compare them with :func:`utc_now`.

Never compare a column from one family against a clock from the other: on this
deployment that is a three-hour error at every boundary.
"""

from datetime import datetime, timedelta, timezone

from flask import current_app

# Deployment default when APP_UTC_OFFSET_HOURS is unset (KIUT is EAT, UTC+3).
# Detached model helpers reuse it so they never fall back to UTC.
DEFAULT_APP_UTC_OFFSET_HOURS = 3

try:
    from zoneinfo import ZoneInfo
except Exception:  # pragma: no cover
    ZoneInfo = None


def utc_now():
    """Return naive UTC now, for audit columns only (never schedules/windows)."""
    return datetime.utcnow()


def app_now_naive():
    """
    Return application-local current time as a naive datetime.
    Stored schedule datetimes in this app are naive local times, so comparisons
    should use the same basis.
    """
    tz_name = (current_app.config.get("APP_TIMEZONE") or "").strip()
    if tz_name and ZoneInfo is not None:
        try:
            return datetime.now(ZoneInfo(tz_name)).replace(tzinfo=None)
        except Exception:
            pass

    # Fallback: fixed offset, defaults to UTC+3 for KIUT deployment context.
    try:
        offset = int(current_app.config.get("APP_UTC_OFFSET_HOURS", DEFAULT_APP_UTC_OFFSET_HOURS))
    except Exception:
        offset = DEFAULT_APP_UTC_OFFSET_HOURS
    return datetime.utcnow() + timedelta(hours=offset)


def utc_to_app_naive(value):
    """
    Convert a UTC datetime into application-local naive datetime.

    Datetimes persisted in DB are stored as UTC (typically naive), while UI
    rendering expects local wall-clock time.
    """
    if value is None:
        return None

    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    else:
        value = value.astimezone(timezone.utc)

    tz_name = (current_app.config.get("APP_TIMEZONE") or "").strip()
    if tz_name and ZoneInfo is not None:
        try:
            return value.astimezone(ZoneInfo(tz_name)).replace(tzinfo=None)
        except Exception:
            pass

    try:
        offset = int(current_app.config.get("APP_UTC_OFFSET_HOURS", DEFAULT_APP_UTC_OFFSET_HOURS))
    except Exception:
        offset = DEFAULT_APP_UTC_OFFSET_HOURS
    return (value + timedelta(hours=offset)).replace(tzinfo=None)


def app_timezone_label():
    """Return a short display label for the configured app timezone."""
    tz_name = (current_app.config.get("APP_TIMEZONE") or "").strip()
    if tz_name in {"Africa/Nairobi", "Africa/Dar_es_Salaam", "Africa/Kampala"}:
        return "EAT"
    return tz_name or f"UTC+{current_app.config.get('APP_UTC_OFFSET_HOURS', '3')}"
