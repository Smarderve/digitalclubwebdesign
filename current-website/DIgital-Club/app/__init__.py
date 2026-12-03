from flask import Flask, flash, redirect, render_template, url_for, request, current_app, jsonify, session
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager, current_user, logout_user
from flask_migrate import Migrate
import os
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv
from app.time_utils import utc_to_app_naive, app_timezone_label
from flask_wtf.csrf import CSRFProtect, CSRFError
from app.security_config import (
    DEV_FALLBACK_SECRET,
    env_bool,
    is_development,
    resolve_allowed_origins,
    resolve_cookie_secure,
    resolve_secret_key,
)
try:
    from zoneinfo import ZoneInfo
except Exception:  # pragma: no cover
    ZoneInfo = None

load_dotenv()

db = SQLAlchemy()
login_manager = LoginManager()
migrate = Migrate()
csrf = CSRFProtect()

def _migrate_password_hash_column():
    """Migrate password_hash column from varchar(128) to varchar(256) if needed"""
    try:
        from sqlalchemy import text
        
        # Check if using PostgreSQL
        db_uri = db.engine.url
        if 'postgresql' in str(db_uri):
            # PostgreSQL: Use ALTER TABLE
            with db.engine.connect() as conn:
                # Check current column type
                result = conn.execute(text("""
                    SELECT character_maximum_length 
                    FROM information_schema.columns 
                    WHERE table_name = 'user' 
                    AND column_name = 'password_hash'
                """))
                row = result.fetchone()
                
                if row and row[0] == 128:
                    print("Migrating password_hash column from varchar(128) to varchar(256)...")
                    conn.execute(text("ALTER TABLE \"user\" ALTER COLUMN password_hash TYPE VARCHAR(256)"))
                    conn.commit()
                    print("✓ Successfully migrated password_hash column to VARCHAR(256)")
                elif row and row[0] == 256:
                    pass  # Already correct, no action needed
        # SQLite doesn't need migration as it doesn't enforce length constraints
    except Exception as e:
        # Silently fail - migration is optional and might fail if column doesn't exist yet
        pass


def _migrate_user_active_account_column():
    """Compatibility migration: add user.is_active_account if missing."""
    try:
        from sqlalchemy import inspect, text

        inspector = inspect(db.engine)
        if 'user' not in inspector.get_table_names():
            return

        cols = {c['name'] for c in inspector.get_columns('user')}
        if 'is_active_account' in cols:
            return

        db_uri = str(db.engine.url)
        with db.engine.connect() as conn:
            if 'postgresql' in db_uri:
                conn.execute(
                    text('ALTER TABLE "user" ADD COLUMN is_active_account BOOLEAN NOT NULL DEFAULT TRUE')
                )
            else:
                # SQLite and others
                conn.execute(
                    text('ALTER TABLE "user" ADD COLUMN is_active_account BOOLEAN NOT NULL DEFAULT 1')
                )
            conn.commit()
    except Exception:
        # Keep startup resilient; proper Alembic migration still exists.
        pass


def _migrate_event_target_audience_column():
    """Compatibility migration: add event.target_audience if missing."""
    try:
        from sqlalchemy import inspect, text

        inspector = inspect(db.engine)
        if 'event' not in inspector.get_table_names():
            return

        cols = {c['name'] for c in inspector.get_columns('event')}
        if 'target_audience' in cols:
            return

        db_uri = str(db.engine.url)
        with db.engine.connect() as conn:
            if 'postgresql' in db_uri:
                conn.execute(
                    text("ALTER TABLE event ADD COLUMN target_audience VARCHAR(20) NOT NULL DEFAULT 'everyone'")
                )
            else:
                conn.execute(
                    text("ALTER TABLE event ADD COLUMN target_audience VARCHAR(20) NOT NULL DEFAULT 'everyone'")
                )
            conn.commit()
    except Exception:
        pass


def _migrate_rsvp_attendee_fields():
    """Compatibility migration: add RSVP attendee fields if missing."""
    try:
        from sqlalchemy import inspect, text

        inspector = inspect(db.engine)
        if 'rsvp' not in inspector.get_table_names():
            return
        cols = {c['name'] for c in inspector.get_columns('rsvp')}
        with db.engine.connect() as conn:
            if 'attendee_type' not in cols:
                conn.execute(text("ALTER TABLE rsvp ADD COLUMN attendee_type VARCHAR(20)"))
            if 'study_field' not in cols:
                conn.execute(text("ALTER TABLE rsvp ADD COLUMN study_field VARCHAR(100)"))
            if 'study_year' not in cols:
                conn.execute(text("ALTER TABLE rsvp ADD COLUMN study_year VARCHAR(20)"))
            if 'non_student_role' not in cols:
                conn.execute(text("ALTER TABLE rsvp ADD COLUMN non_student_role VARCHAR(30)"))
            conn.commit()
    except Exception:
        pass


def _migrate_competition_enrollment_notice_fields():
    """Compatibility migration: add competition enrollment notice fields if missing."""
    try:
        from sqlalchemy import inspect, text

        inspector = inspect(db.engine)
        if 'competition_enrollment' not in inspector.get_table_names():
            return
        cols = {c['name'] for c in inspector.get_columns('competition_enrollment')}
        with db.engine.connect() as conn:
            if 'admin_notice' not in cols:
                conn.execute(text("ALTER TABLE competition_enrollment ADD COLUMN admin_notice TEXT"))
            if 'admin_notice_by' not in cols:
                conn.execute(text("ALTER TABLE competition_enrollment ADD COLUMN admin_notice_by INTEGER"))
            if 'admin_notice_at' not in cols:
                conn.execute(text("ALTER TABLE competition_enrollment ADD COLUMN admin_notice_at DATETIME"))
            conn.commit()
    except Exception:
        pass


def _migrate_competition_criteria_visibility():
    """Compatibility migration: add competition criteria visibility flag if missing."""
    try:
        from sqlalchemy import inspect, text

        inspector = inspect(db.engine)
        if 'competition_criteria' not in inspector.get_table_names():
            return
        cols = {c['name'] for c in inspector.get_columns('competition_criteria')}
        if 'is_visible_to_members' in cols:
            return
        with db.engine.connect() as conn:
            conn.execute(
                text("ALTER TABLE competition_criteria ADD COLUMN is_visible_to_members BOOLEAN NOT NULL DEFAULT 1")
            )
            conn.commit()
    except Exception:
        pass


def _migrate_team_member_workflow_and_competition_team_tables():
    """Compatibility migration for member-owned teams + team competitions."""
    try:
        from sqlalchemy import inspect, text
        from app.models import (
            CompetitionTeamEnrollment,
            CompetitionTeamEnrollmentMember,
            CompetitionTeamSubmission,
            CompetitionTeamScore,
            TeamCompetitionPoint,
        )

        inspector = inspect(db.engine)
        table_names = set(inspector.get_table_names())

        if 'team' in table_names:
            cols = {c['name'] for c in inspector.get_columns('team')}
            with db.engine.connect() as conn:
                if 'created_by_member_id' not in cols:
                    conn.execute(text("ALTER TABLE team ADD COLUMN created_by_member_id INTEGER"))
                if 'total_points' not in cols:
                    conn.execute(text("ALTER TABLE team ADD COLUMN total_points INTEGER NOT NULL DEFAULT 0"))
                if 'is_open' not in cols:
                    conn.execute(text("ALTER TABLE team ADD COLUMN is_open BOOLEAN NOT NULL DEFAULT 1"))
                if 'is_suspended' not in cols:
                    conn.execute(text("ALTER TABLE team ADD COLUMN is_suspended BOOLEAN NOT NULL DEFAULT 0"))
                if 'suspension_reason' not in cols:
                    conn.execute(text("ALTER TABLE team ADD COLUMN suspension_reason TEXT"))
                if 'suspended_at' not in cols:
                    conn.execute(text("ALTER TABLE team ADD COLUMN suspended_at DATETIME"))
                if 'suspended_by_user_id' not in cols:
                    conn.execute(text("ALTER TABLE team ADD COLUMN suspended_by_user_id INTEGER"))
                if 'admin_notice' not in cols:
                    conn.execute(text("ALTER TABLE team ADD COLUMN admin_notice TEXT"))
                if 'admin_notice_at' not in cols:
                    conn.execute(text("ALTER TABLE team ADD COLUMN admin_notice_at DATETIME"))
                conn.commit()

        if 'team_member' in table_names:
            cols = {c['name'] for c in inspector.get_columns('team_member')}
            with db.engine.connect() as conn:
                if 'status' not in cols:
                    conn.execute(text("ALTER TABLE team_member ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'approved'"))
                if 'requested_at' not in cols:
                    conn.execute(text("ALTER TABLE team_member ADD COLUMN requested_at DATETIME"))
                if 'approved_at' not in cols:
                    conn.execute(text("ALTER TABLE team_member ADD COLUMN approved_at DATETIME"))
                if 'approved_by_member_id' not in cols:
                    conn.execute(text("ALTER TABLE team_member ADD COLUMN approved_by_member_id INTEGER"))
                conn.commit()

        # Create new team-competition tables if migration wasn't applied.
        CompetitionTeamEnrollment.__table__.create(bind=db.engine, checkfirst=True)
        CompetitionTeamEnrollmentMember.__table__.create(bind=db.engine, checkfirst=True)
        CompetitionTeamSubmission.__table__.create(bind=db.engine, checkfirst=True)
        CompetitionTeamScore.__table__.create(bind=db.engine, checkfirst=True)
        TeamCompetitionPoint.__table__.create(bind=db.engine, checkfirst=True)

        # Backfill new team-enrollment notice columns for older databases.
        inspector = inspect(db.engine)
        if 'competition_team_enrollment' in inspector.get_table_names():
            cols = {c['name'] for c in inspector.get_columns('competition_team_enrollment')}
            with db.engine.connect() as conn:
                if 'admin_notice' not in cols:
                    conn.execute(text("ALTER TABLE competition_team_enrollment ADD COLUMN admin_notice TEXT"))
                if 'admin_notice_by' not in cols:
                    conn.execute(text("ALTER TABLE competition_team_enrollment ADD COLUMN admin_notice_by INTEGER"))
                if 'admin_notice_at' not in cols:
                    conn.execute(text("ALTER TABLE competition_team_enrollment ADD COLUMN admin_notice_at DATETIME"))
                conn.commit()
    except Exception:
        pass


def _migrate_quiz_reminder_tables():
    """Compatibility migration for warmup reminder preference/log tables."""
    try:
        from app.models import QuizReminderPreference, QuizReminderNotification
        QuizReminderPreference.__table__.create(bind=db.engine, checkfirst=True)
        QuizReminderNotification.__table__.create(bind=db.engine, checkfirst=True)
    except Exception:
        pass


def _migrate_member_notification_tables():
    """Compatibility migration for admin/member messaging tables."""
    try:
        from app.models import NotificationBatch, MemberNotification
        NotificationBatch.__table__.create(bind=db.engine, checkfirst=True)
        MemberNotification.__table__.create(bind=db.engine, checkfirst=True)
    except Exception:
        pass


def _migrate_election_tables():
    """Compatibility migration for leadership election tables."""
    from sqlalchemy import inspect, text
    try:
        from app.models import (
            LeadershipPositionTemplate,
            Election,
            ElectionPosition,
            ElectionCandidate,
            ElectionVote,
        )
        from app.election_utils import DEFAULT_POSITIONS

        LeadershipPositionTemplate.__table__.create(bind=db.engine, checkfirst=True)
        Election.__table__.create(bind=db.engine, checkfirst=True)
        ElectionPosition.__table__.create(bind=db.engine, checkfirst=True)
        ElectionCandidate.__table__.create(bind=db.engine, checkfirst=True)
        ElectionVote.__table__.create(bind=db.engine, checkfirst=True)

        # Add newer columns to existing tables where missing.
        inspector = inspect(db.engine)

        def _cols(table):
            try:
                return {c['name'] for c in inspector.get_columns(table)}
            except Exception:
                return set()

        tpl_cols = _cols('leadership_position_template')
        add_tpl = []
        if 'subtitle' not in tpl_cols:
            add_tpl.append("ALTER TABLE leadership_position_template ADD COLUMN subtitle VARCHAR(200)")
        if 'roles' not in tpl_cols:
            add_tpl.append("ALTER TABLE leadership_position_template ADD COLUMN roles TEXT")
        if 'default_seats' not in tpl_cols:
            add_tpl.append("ALTER TABLE leadership_position_template ADD COLUMN default_seats INTEGER DEFAULT 1")

        pos_cols = _cols('election_position')
        add_pos = []
        if 'subtitle' not in pos_cols:
            add_pos.append("ALTER TABLE election_position ADD COLUMN subtitle VARCHAR(200)")
        if 'roles' not in pos_cols:
            add_pos.append("ALTER TABLE election_position ADD COLUMN roles TEXT")

        with db.engine.begin() as conn:
            for stmt in add_tpl + add_pos:
                conn.execute(text(stmt))

        # Seed / refresh canonical positions from the roles document.
        _seed_default_election_positions(LeadershipPositionTemplate, DEFAULT_POSITIONS)
    except Exception:
        db.session.rollback()


def _seed_default_election_positions(LeadershipPositionTemplate, DEFAULT_POSITIONS):
    """Replace the legacy default templates with the canonical KIUT positions."""
    legacy_titles = {
        'President', 'Vice President', 'Secretary General',
        'Technical Lead', 'Events Coordinator',
    }
    canonical_titles = {p[0] for p in DEFAULT_POSITIONS}

    # Remove legacy defaults that are not referenced by any election.
    for tpl in LeadershipPositionTemplate.query.filter(
        LeadershipPositionTemplate.title.in_(legacy_titles)
    ).all():
        if tpl.title not in canonical_titles and len(tpl.election_positions) == 0:
            db.session.delete(tpl)
    db.session.commit()

    # Insert / update the canonical positions.
    for order, (title, subtitle, seats, roles) in enumerate(DEFAULT_POSITIONS, start=1):
        tpl = LeadershipPositionTemplate.query.filter_by(title=title).first()
        roles_text = '\n'.join(roles)
        if tpl is None:
            db.session.add(LeadershipPositionTemplate(
                title=title,
                subtitle=subtitle,
                roles=roles_text,
                default_seats=seats,
                display_order=order,
                is_active=True,
            ))
        else:
            # Backfill new fields if empty, keep admin edits otherwise.
            if not tpl.subtitle:
                tpl.subtitle = subtitle
            if not tpl.roles:
                tpl.roles = roles_text
            if not tpl.default_seats:
                tpl.default_seats = seats
    db.session.commit()

def create_app():
    app = Flask(__name__)
    
    # Configuration
    app.config['ENVIRONMENT'] = 'development' if is_development() else 'production'
    # Fail closed: outside development a missing SECRET_KEY stops startup instead
    # of signing sessions, CSRF tokens and reset links with a public fallback.
    app.config['SECRET_KEY'] = resolve_secret_key()
    if app.config['SECRET_KEY'] == DEV_FALLBACK_SECRET:
        app.logger.warning(
            'SECRET_KEY is unset: using the development-only fallback. '
            'This is refused outside FLASK_ENV=development.'
        )
    
    app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL') or 'sqlite:///digital_club_01.db'
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['UPLOAD_FOLDER'] = os.path.join(app.root_path, 'static', 'uploads')
    # Payment evidence is private: kept out of the publicly served static tree.
    app.config['PAYMENT_EVIDENCE_FOLDER'] = os.path.join(app.instance_path, 'payment_evidence')
    # Event gallery photographs stay private until their gallery is published.
    app.config['EVENT_GALLERY_FOLDER'] = os.path.join(app.instance_path, 'event_galleries')
    app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size
    app.config['TURNSTILE_SITE_KEY'] = os.environ.get('TURNSTILE_SITE_KEY', '')
    app.config['TURNSTILE_SECRET_KEY'] = os.environ.get('TURNSTILE_SECRET_KEY', '')
    app.config['REDIS_URL'] = os.environ.get('REDIS_URL', '')
    app.config['APP_TIMEZONE'] = os.environ.get('APP_TIMEZONE', 'Africa/Nairobi')
    app.config['APP_UTC_OFFSET_HOURS'] = os.environ.get('APP_UTC_OFFSET_HOURS', '3')
    app.config['QUIZ_REMINDER_RUN_ON_REQUEST'] = os.environ.get('QUIZ_REMINDER_RUN_ON_REQUEST', '1') == '1'
    # Session / remember-me settings
    app.config['PERMANENT_SESSION_LIFETIME'] = timedelta(days=int(os.environ.get('SESSION_LIFETIME_DAYS', '30')))
    app.config['REMEMBER_COOKIE_DURATION'] = timedelta(days=int(os.environ.get('REMEMBER_LIFETIME_DAYS', '30')))
    app.config['REMEMBER_COOKIE_SECURE'] = env_bool('REMEMBER_COOKIE_SECURE', not is_development())
    app.config['REMEMBER_COOKIE_HTTPONLY'] = True
    app.config['SESSION_COOKIE_HTTPONLY'] = True
    # Phase 6: a named cookie instead of Flask's generic "session". One-time
    # effect: visitors signed in before this change are signed out once.
    app.config['SESSION_COOKIE_NAME'] = os.environ.get('SESSION_COOKIE_NAME', 'kiut_session')
    app.config['SESSION_COOKIE_SECURE'] = resolve_cookie_secure()
    app.config['SESSION_COOKIE_SAMESITE'] = os.environ.get('SESSION_COOKIE_SAMESITE', 'Lax')
    # JSON API surface: rate limiting (process-local, see app/api/ratelimit.py)
    app.config['RATELIMIT_ENABLED'] = env_bool('RATELIMIT_ENABLED', True)
    app.config['API_RATE_LIMITS'] = {
        'default': (120, 60),
        'health': (60, 60),
        'ready': (30, 60),
        'diagnostics': (10, 60),
        'csrf': (60, 60),
        'csrf_verify': (30, 60),
        'me': (60, 60),
        # Authentication. Sign-in and registration are the abuse-prone doors, so
        # they are limited per address as well as per account once signed in.
        'auth_login': (10, 60),
        'auth_logout': (30, 60),
        'auth_register': (5, 3600),
        'auth_approval': (15, 60),
        'auth_forgot': (5, 3600),
        'auth_reset': (10, 3600),
        # Member panel. Reads are frequent (a dashboard refresh is several
        # requests); writes are separate so a form cannot exhaust the reads.
        'member_read': (240, 60),
        'member_write': (60, 60),
        'member_search': (60, 60),
        # Admin portal. Reads are a separate bucket so a dashboard refresh
        # cannot exhaust the write budget (and vice versa).
        'admin_read': (180, 60),
        'admin_write': (60, 60),
        # Social graph writes: follows, requests and blocks are deliberate user
        # actions; the bucket is tighter than the generic member write budget.
        'social_write': (30, 60),
        # Public website content. Reads are generous; the two anonymous writes
        # and the ID oracle are tight.
        'public_read': (180, 60),
        'public_stats': (60, 60),
        'public_search': (60, 60),
        'public_rsvp': (10, 3600),
        'public_newsletter': (5, 3600),
        'verify_id': (20, 60),
    }
    
    # URL generation (for emails, etc.)
    # Leave SERVER_NAME unset in hosted environments (Railway, etc.): when it is set,
    # Flask returns 404 for any request whose Host header does not match it, which breaks
    # platform healthchecks and *.up.railway.app domains. Unset, url_for(_external=True)
    # derives the host from the incoming request, which is what we want.
    # Only set SERVER_NAME when URLs must be built outside a request context.
    app.config['SERVER_NAME'] = os.environ.get('SERVER_NAME') or None
    app.config['PREFERRED_URL_SCHEME'] = os.environ.get('PREFERRED_URL_SCHEME', 'https')
    
    # Initialize extensions
    db.init_app(app)
    login_manager.init_app(app)
    migrate.init_app(app, db)

    # --- CSRF protection (application-wide, decision D5) ---------------------
    # The token is bound to the Flask session, accepted from the X-CSRF-Token
    # header (API/fetch) or the csrf_token form field (HTML forms), and has no
    # fixed expiry: it lives exactly as long as the session does.
    app.config['WTF_CSRF_ENABLED'] = True
    app.config['WTF_CSRF_CHECK_DEFAULT'] = True
    app.config['WTF_CSRF_HEADERS'] = ['X-CSRF-Token']
    app.config['WTF_CSRF_TIME_LIMIT'] = None
    app.config['ALLOWED_ORIGINS'] = resolve_allowed_origins()

    def _reject_untrusted_origin():
        if request.path.startswith('/api/'):
            from app.api.responses import error as api_error
            return api_error('ORIGIN_NOT_ALLOWED', 'The request origin is not allowed.', 403)
        return render_template('errors/csrf.html'), 403

    @app.before_request
    def enforce_request_origin():
        """Independent second gate for state-changing browser requests."""
        if request.method not in ('POST', 'PUT', 'PATCH', 'DELETE'):
            return None
        source = request.headers.get('Origin') or request.headers.get('Referer')
        if not source:
            # Non-browser client (curl, tests, server-to-server). The CSRF token
            # is still required, so this is not a bypass.
            return None
        from urllib.parse import urlparse
        netloc = urlparse(source).netloc.lower()
        if not netloc:
            return _reject_untrusted_origin()
        if netloc == request.host.lower():
            return None
        if netloc in app.config.get('ALLOWED_ORIGINS', set()):
            return None
        return _reject_untrusted_origin()

    # Registered after the origin gate so both run in that order.
    csrf.init_app(app)

    @app.errorhandler(CSRFError)
    def handle_csrf_error(exc):
        if request.path.startswith('/api/'):
            from app.api.responses import error as api_error
            return api_error(
                'CSRF_TOKEN_INVALID',
                'A valid CSRF token is required for this request.',
                403,
            )
        return render_template('errors/csrf.html'), 400

    @app.after_request
    def add_api_response_headers(response):
        if request.path.startswith('/api/'):
            from app.api.responses import get_request_id
            if 'X-Request-ID' not in response.headers:
                response.headers['X-Request-ID'] = get_request_id()
            response.headers.setdefault('X-Content-Type-Options', 'nosniff')
            response.headers.setdefault('Cache-Control', 'no-store')
        return response
    
    # Do not auto-create tables here; schema changes must go through Alembic migrations.
    with app.app_context():
        # Keep this compatibility migration for existing databases.
        _migrate_password_hash_column()
        _migrate_user_active_account_column()
        _migrate_event_target_audience_column()
        _migrate_rsvp_attendee_fields()
        _migrate_competition_enrollment_notice_fields()
        _migrate_competition_criteria_visibility()
        _migrate_team_member_workflow_and_competition_team_tables()
        _migrate_quiz_reminder_tables()
        _migrate_member_notification_tables()
        _migrate_election_tables()
    
    # Configure login manager
    login_manager.login_view = 'auth.login'
    login_manager.login_message = 'Please log in to access this page.'
    login_manager.login_message_category = 'info'
    
    # Create upload directories
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
    os.makedirs(os.path.join(app.config['UPLOAD_FOLDER'], 'profiles'), exist_ok=True)
    os.makedirs(os.path.join(app.config['UPLOAD_FOLDER'], 'gallery'), exist_ok=True)
    os.makedirs(os.path.join(app.config['UPLOAD_FOLDER'], 'digital_ids'), exist_ok=True)
    os.makedirs(os.path.join(app.config['UPLOAD_FOLDER'], 'competitions'), exist_ok=True)
    os.makedirs(os.path.join(app.config['UPLOAD_FOLDER'], 'elections', 'passports'), exist_ok=True)
    os.makedirs(os.path.join(app.config['UPLOAD_FOLDER'], 'quiz_resources'), exist_ok=True)

    @app.route('/healthz')
    def healthz():
        """Lightweight liveness probe for hosted platforms (no DB, no templates).

        Use this as the platform healthcheck path: '/' returns a 302 to /home,
        and /home renders the full homepage with database queries.
        """
        return jsonify(status='ok'), 200

    @app.template_filter('app_local')
    def app_local_filter(value):
        return utc_to_app_naive(value)

    @app.context_processor
    def inject_member_notification_counts():
        unread_member_notifications = 0
        try:
            from app.models import MemberNotification
            if current_user.is_authenticated and current_user.role != 'admin' and getattr(current_user, 'member', None):
                unread_member_notifications = MemberNotification.query.filter_by(
                    member_id=current_user.member.id,
                    is_read=False
                ).count()
        except Exception:
            unread_member_notifications = 0
        return {
            'unread_member_notifications': unread_member_notifications
        }

    @app.context_processor
    def inject_guards():
        try:
            from app.models import CompetitionGuard
            all_guards = CompetitionGuard.query.order_by(
                CompetitionGuard.created_at.desc(),
                CompetitionGuard.id.desc()
            ).all()
            # Keep the latest guard per level so widget always shows current champions by level.
            seen_levels = set()
            guards = []
            for g in all_guards:
                if g.level in seen_levels:
                    continue
                guards.append(g)
                seen_levels.add(g.level)
                if len(guards) >= 3:
                    break
            guards.sort(key=lambda item: item.level)
        except Exception:
            db.session.rollback()
            guards = []
        return {
            'guards_week': guards,
            'current_year': datetime.now().year,
            'app_timezone_label': app_timezone_label()
        }

    @app.before_request
    def enforce_active_accounts():
        # User.is_active mirrors is_active_account, and Flask-Login derives
        # is_authenticated from is_active, so a deactivated account never looks
        # authenticated. Detect it from the session instead: a session that still
        # names a user which cannot authenticate means the account was deactivated
        # (or deleted) after sign-in.
        if current_user.is_authenticated:
            return
        if not session.get('_user_id'):
            return
        logout_user()
        if request.path.startswith('/api/'):
            from app.api.responses import error as api_error
            return api_error('ACCOUNT_INACTIVE', 'This account is not active.', 403)
        flash('Your account has been deactivated. Please contact an administrator.', 'error')
        return redirect(url_for('auth.login'))

    def _get_app_timezone():
        return None

    @app.before_request
    def track_daily_active_users():
        if not current_user.is_authenticated:
            return
        if request.endpoint == 'static' or request.path.startswith('/static/'):
            return
        if not (request.path.startswith('/admin') or request.path.startswith('/member')):
            return
        try:
            from app.models import DailyActiveUser
            now_utc = datetime.now(timezone.utc).replace(tzinfo=None)
            local_date = utc_to_app_naive(now_utc).date()
            entry = DailyActiveUser.query.filter_by(
                user_id=current_user.id,
                activity_date=local_date
            ).first()
            if entry:
                entry.last_seen_at = now_utc
            else:
                entry = DailyActiveUser(
                    user_id=current_user.id,
                    activity_date=local_date,
                    first_seen_at=now_utc,
                    last_seen_at=now_utc
                )
                db.session.add(entry)
            db.session.commit()
        except Exception:
            db.session.rollback()

    @app.before_request
    def process_quiz_reminders():
        if not app.config.get('QUIZ_REMINDER_RUN_ON_REQUEST', False):
            return
        if request.endpoint == 'static' or request.path.startswith('/static/'):
            return
        try:
            from app.quiz_reminders import process_quiz_reminders_once
            process_quiz_reminders_once()
        except Exception:
            db.session.rollback()
    
    # User loader for Flask-Login
    from app.models import User
    
    @login_manager.user_loader
    def load_user(user_id):
        return User.query.get(int(user_id))
    
    # Register blueprints (election route modules must import before register_blueprint)
    from app.routes.main import main_bp
    from app.routes.auth import auth_bp
    from app.routes.admin import admin_bp
    from app.routes.member import member_bp
    from app.routes.quizmaster import quizmaster_bp
    from app.routes.verification import verification_bp
    from app.routes import election_admin  # noqa: F401
    from app.routes import election_member  # noqa: F401

    app.register_blueprint(main_bp)
    app.register_blueprint(auth_bp, url_prefix='/auth')
    app.register_blueprint(admin_bp, url_prefix='/admin')
    app.register_blueprint(member_bp, url_prefix='/member')
    app.register_blueprint(quizmaster_bp, url_prefix='/quizmaster')
    app.register_blueprint(verification_bp)

    # JSON API foundation (separate handlers, same app and extensions).
    from app.api import api_bp
    from app.api.errors import register_api_error_handlers
    app.register_blueprint(api_bp)
    register_api_error_handlers(app)

    @app.errorhandler(404)
    def handle_not_found(error):
        if request.path.startswith('/api/'):
            from app.api.responses import error as api_error
            return api_error('NOT_FOUND', 'The requested resource does not exist.', 404)
        return redirect(url_for('main.index'))

    return app
