from flask_login import UserMixin
from flask import has_app_context
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timedelta
import json
from app import db
from app.secret_crypto import encrypt_secret_value, decrypt_secret_value
from app.time_utils import DEFAULT_APP_UTC_OFFSET_HOURS, app_now_naive

# do not touch it if you don't know what your doing the moment you conflict the  database scheme you will endup with errors 
class User(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(20000))  # Increased to 256 to accommodate scrypt hashes
    role = db.Column(db.String(20), default='student')  # admin or student
    is_approved = db.Column(db.Boolean, default=False)
    is_active_account = db.Column(db.Boolean, default=True, nullable=False)
    is_super_admin = db.Column(db.Boolean, default=False)  # Super admin cannot be demoted
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationship to member profile
    member = db.relationship('Member', backref='user', uselist=False, cascade='all, delete-orphan')
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    @property
    def is_active(self):
        # Flask-Login uses this to allow/block authentication.
        return bool(self.is_active_account)
    
    def __repr__(self):
        return f'<User {self.email}>'

class DailyActiveUser(db.Model):
    __tablename__ = 'daily_active_user'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    activity_date = db.Column(db.Date, nullable=False, index=True)
    first_seen_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    last_seen_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    user = db.relationship('User', backref='daily_active_logs')

    __table_args__ = (
        db.UniqueConstraint('user_id', 'activity_date', name='uq_daily_active_user'),
    )

    def __repr__(self):
        return f'<DailyActiveUser {self.user_id} {self.activity_date}>'

# Sections of the public member profile a member may hide individually.
MEMBER_PRIVACY_SECTIONS = ('bio', 'skills', 'interests', 'links', 'projects', 'achievements')


class Member(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    full_name = db.Column(db.String(100), nullable=False)
    title = db.Column(db.String(100))  # e.g., "Software Developer", "Data Scientist"
    bio = db.Column(db.Text)
    profile_image = db.Column(db.String(200))
    course = db.Column(db.String(100))  # e.g., "Computer Science", "IT"
    year = db.Column(db.String(20))  # e.g., "Year 2", "Graduate"
    status = db.Column(db.String(20), default='student')  # student or alumni
    phone = db.Column(db.String(20))
    github = db.Column(db.String(200))
    linkedin = db.Column(db.String(200))
    projects_json = db.Column(db.Text)  # JSON string of projects
    areas_of_interest = db.Column(db.Text)  # Comma-separated areas
    # Profile privacy (MD5). New profiles start private; the privacy migration
    # backfilled existing approved members to public.
    profile_visibility = db.Column(
        db.String(10), nullable=False, default='private', server_default='private'
    )
    discoverable = db.Column(
        db.Boolean, nullable=False, default=False, server_default=db.text('0')
    )
    privacy_sections = db.Column(db.Text)  # JSON map of section -> bool
    # Avatar identity. The photo stays in profile_image; these columns record
    # the member's chosen alternative and are only used when no photo exists.
    gender = db.Column(db.String(20))  # male | female | rather_not_say | null
    avatar_icon = db.Column(db.String(40))  # one of AVATAR_ICONS, or null
    avatar_theme = db.Column(db.String(40))  # one of AVATAR_THEMES, or null
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Digital ID fields
    member_id_number = db.Column(db.String(20), unique=True)  # Format: DC-YYYY-XXXX
    digital_id_path = db.Column(db.String(200))  # Path to generated ID image
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationship to projects
    projects = db.relationship('Project', backref='member', lazy='dynamic')
    
    # Relationships for rewards and payments
    reward_transactions = db.relationship('RewardTransaction', backref='member', lazy='dynamic', foreign_keys='RewardTransaction.member_id')
    member_trophies = db.relationship('MemberTrophy', backref='member', lazy='dynamic')
    membership_payments = db.relationship('MembershipPayment', backref='member', lazy='dynamic')
    
    def get_projects(self):
        if self.projects_json:
            try:
                return json.loads(self.projects_json)
            except:
                return []
        return []
    
    def set_projects(self, projects_list):
        self.projects_json = json.dumps(projects_list)
    
    def get_areas_list(self):
        if self.areas_of_interest:
            return [area.strip() for area in self.areas_of_interest.split(',')]
        return []

    def get_privacy(self):
        """Visibility settings, defaulting to the least-exposing reading.

        An unset or corrupt ``privacy_sections`` value, or an unknown
        ``profile_visibility``, is treated as private rather than guessed at.
        Section flags default to visible, but they only matter once the profile
        itself is public.
        """
        stored = {}
        if self.privacy_sections:
            try:
                parsed = json.loads(self.privacy_sections)
            except (TypeError, ValueError):
                parsed = None
            if isinstance(parsed, dict):
                stored = parsed
        visibility = self.profile_visibility
        if visibility not in ('public', 'private'):
            visibility = 'private'
        return {
            'profile_visibility': visibility,
            'discoverable': bool(self.discoverable),
            'sections': {
                name: bool(stored.get(name, True)) for name in MEMBER_PRIVACY_SECTIONS
            },
        }

    def is_profile_public(self):
        return self.get_privacy()['profile_visibility'] == 'public'

    def is_discoverable(self):
        """Listed in directories only when the profile is public and opted in."""
        privacy = self.get_privacy()
        return privacy['profile_visibility'] == 'public' and privacy['discoverable']
    
    def generate_member_id(self):
        """Generate a unique member ID number in format DC-YYYY-XXXX"""
        if self.member_id_number:
            return self.member_id_number
        
        year = self.created_at.year if self.created_at else datetime.utcnow().year
        
        # Find the highest number for this year
        prefix = f'DC-{year}-'
        last_member = Member.query.filter(
            Member.member_id_number.like(f'{prefix}%')
        ).order_by(Member.member_id_number.desc()).first()
        
        if last_member and last_member.member_id_number:
            try:
                last_number = int(last_member.member_id_number.split('-')[-1])
                new_number = last_number + 1
            except:
                new_number = 1
        else:
            new_number = 1
        
        self.member_id_number = f'{prefix}{new_number:04d}'
        return self.member_id_number
    
    def needs_id_regeneration(self):
        """Check if digital ID needs to be regenerated"""
        # Regenerate if no ID exists or no image file
        if not self.digital_id_path:
            return True
        
        # Check if the file actually exists
        import os
        from flask import current_app
        if current_app:
            id_path = os.path.join(current_app.config['UPLOAD_FOLDER'], 'digital_ids', self.digital_id_path)
            if not os.path.exists(id_path):
                return True
        
        return False
    
    def get_total_points(self):
        """Calculate total reward points from all transactions"""
        total = db.session.query(db.func.sum(RewardTransaction.points)).filter(
            RewardTransaction.member_id == self.id
        ).scalar()
        return total or 0
    
    def get_current_trophies(self):
        """Get all earned trophies sorted by display order"""
        return [mt.trophy for mt in self.member_trophies.join(Trophy).order_by(Trophy.display_order.asc()).all()]
    
    def has_valid_membership(self):
        """Check if a verified payment covers today.

        A pending or rejected submission is history, not entitlement: only a
        payment whose status is ``verified`` can grant Premium.
        """
        today = datetime.utcnow().date()
        valid_payment = MembershipPayment.query.filter(
            MembershipPayment.member_id == self.id,
            MembershipPayment.status == 'verified',
            MembershipPayment.start_date <= today,
            MembershipPayment.end_date >= today
        ).first()
        return valid_payment is not None
    
    def get_membership_status(self):
        """Return membership status: 'valid', 'expired', or 'none'

        Pending submissions do not create a membership, so an account with only
        a pending payment still reads ``none`` (Free).
        """
        verified = self.membership_payments.filter_by(status='verified').first()
        if not verified:
            return 'none'
        
        if self.has_valid_membership():
            return 'valid'
        
        return 'expired'
    
    def get_latest_payment(self):
        """Get the most recent verified payment."""
        return self.membership_payments.filter_by(status='verified').order_by(
            MembershipPayment.end_date.desc()
        ).first()

    def get_pending_payment(self):
        """Return the member's open payment submission, if one exists."""
        return self.membership_payments.filter_by(status='pending').order_by(
            MembershipPayment.created_at.desc()
        ).first()
    
    def get_days_since_expiration(self):
        """Get number of days since membership expired (0 if valid or no payments)"""
        latest_payment = self.get_latest_payment()
        if not latest_payment:
            return 0
        
        if self.has_valid_membership():
            return 0
        
        today = datetime.utcnow().date()
        days_expired = (today - latest_payment.end_date).days
        return max(0, days_expired)
    
    def __repr__(self):
        return f'<Member {self.full_name}>'

class Leader(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    position = db.Column(db.String(100), nullable=False)  # e.g., "President", "Vice President"
    display_order = db.Column(db.Integer, default=0)
    
    # Relationship to User and Member
    user = db.relationship('User', backref='leader')
    
    @property
    def member(self):
        """Get the member profile for this leader"""
        return self.user.member if self.user else None
    
    def __repr__(self):
        return f'<Leader {self.position}>'


# Leadership elections
class LeadershipPositionTemplate(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(100), nullable=False, unique=True)
    subtitle = db.Column(db.String(200))  # short tagline, e.g. "Overall Leadership & Strategic Direction"
    description = db.Column(db.Text)
    roles = db.Column(db.Text)  # newline-separated responsibilities
    default_seats = db.Column(db.Integer, default=1)
    display_order = db.Column(db.Integer, default=0)
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def role_list(self):
        if not self.roles:
            return []
        return [r.strip() for r in self.roles.splitlines() if r.strip()]

    def __repr__(self):
        return f'<LeadershipPositionTemplate {self.title}>'


class Election(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    term_label = db.Column(db.String(100))
    status = db.Column(db.String(20), default='draft')  # draft, nominations, screening, voting, counting, finalized, archived, cancelled

    application_starts_at = db.Column(db.DateTime)
    application_ends_at = db.Column(db.DateTime)
    screening_ends_at = db.Column(db.DateTime)
    voting_starts_at = db.Column(db.DateTime)
    voting_ends_at = db.Column(db.DateTime)

    requires_paid_membership = db.Column(db.Boolean, default=False)
    allow_multiple_positions = db.Column(db.Boolean, default=False)
    show_live_results = db.Column(db.Boolean, default=False)

    financial_period_id = db.Column(db.Integer, db.ForeignKey('financial_period.id'))
    created_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    finalized_at = db.Column(db.DateTime)
    finalized_by = db.Column(db.Integer, db.ForeignKey('user.id'))

    creator = db.relationship('User', foreign_keys=[created_by], backref='elections_created')
    finalizer = db.relationship('User', foreign_keys=[finalized_by], backref='elections_finalized')
    financial_period = db.relationship('FinancialPeriod', backref='elections')
    positions = db.relationship('ElectionPosition', backref='election', lazy='dynamic', cascade='all, delete-orphan')
    candidates = db.relationship('ElectionCandidate', backref='election', lazy='dynamic', cascade='all, delete-orphan')
    votes = db.relationship('ElectionVote', backref='election', lazy='dynamic', cascade='all, delete-orphan')

    def _now(self):
        return datetime.now()

    def is_application_open(self):
        now = self._now()
        return (
            self.status in ('nominations', 'screening')
            and self.application_starts_at
            and self.application_ends_at
            and self.application_starts_at <= now <= self.application_ends_at
        )

    def is_voting_open(self):
        now = self._now()
        return (
            self.status == 'voting'
            and self.voting_starts_at
            and self.voting_ends_at
            and self.voting_starts_at <= now <= self.voting_ends_at
        )

    def candidates_visible(self):
        """Approved candidates are visible once screening starts and through voting/finalized."""
        if self.status in ('screening', 'voting', 'counting', 'finalized'):
            return True
        return self.status == 'nominations' and self.candidates.filter_by(status='approved').count() > 0

    def __repr__(self):
        return f'<Election {self.title}>'


class ElectionPosition(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    election_id = db.Column(db.Integer, db.ForeignKey('election.id'), nullable=False)
    template_id = db.Column(db.Integer, db.ForeignKey('leadership_position_template.id'))
    title = db.Column(db.String(100), nullable=False)
    subtitle = db.Column(db.String(200))
    description = db.Column(db.Text)
    roles = db.Column(db.Text)  # newline-separated responsibilities
    display_order = db.Column(db.Integer, default=0)
    seats_available = db.Column(db.Integer, default=1)

    template = db.relationship('LeadershipPositionTemplate', backref='election_positions')

    def role_list(self):
        if not self.roles:
            return []
        return [r.strip() for r in self.roles.splitlines() if r.strip()]
    candidates = db.relationship('ElectionCandidate', backref='position', lazy='dynamic', cascade='all, delete-orphan')
    votes = db.relationship('ElectionVote', backref='position', lazy='dynamic', cascade='all, delete-orphan')

    __table_args__ = (db.UniqueConstraint('election_id', 'title', name='_election_position_title_uc'),)


class ElectionCandidate(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    election_id = db.Column(db.Integer, db.ForeignKey('election.id'), nullable=False)
    election_position_id = db.Column(db.Integer, db.ForeignKey('election_position.id'), nullable=False)
    member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=False)
    status = db.Column(db.String(20), default='draft')  # draft, submitted, under_review, approved, rejected, withdrawn, disqualified
    manifesto = db.Column(db.Text)
    passport_image = db.Column(db.String(255))
    submitted_at = db.Column(db.DateTime)
    reviewed_by = db.Column(db.Integer, db.ForeignKey('user.id'))
    reviewed_at = db.Column(db.DateTime)
    review_note = db.Column(db.Text)
    rejection_reason = db.Column(db.Text)
    vote_count = db.Column(db.Integer, default=0)
    rank = db.Column(db.Integer)
    is_winner = db.Column(db.Boolean, default=False)

    member = db.relationship('Member', backref='election_candidacies')
    reviewer = db.relationship('User', foreign_keys=[reviewed_by], backref='election_candidate_reviews')
    votes = db.relationship('ElectionVote', backref='candidate', lazy='dynamic', cascade='all, delete-orphan')

    __table_args__ = (db.UniqueConstraint('election_position_id', 'member_id', name='_election_candidate_position_member_uc'),)


class ElectionVote(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    election_id = db.Column(db.Integer, db.ForeignKey('election.id'), nullable=False)
    election_position_id = db.Column(db.Integer, db.ForeignKey('election_position.id'), nullable=False)
    voter_member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=False)
    candidate_id = db.Column(db.Integer, db.ForeignKey('election_candidate.id'), nullable=False)
    cast_at = db.Column(db.DateTime, default=datetime.utcnow)

    voter = db.relationship('Member', backref='election_votes_cast')
    __table_args__ = (db.UniqueConstraint('election_position_id', 'voter_member_id', name='_election_vote_position_voter_uc'),)


class News(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    content = db.Column(db.Text, nullable=False)
    image = db.Column(db.String(200))
    category = db.Column(db.String(50), default='general')  # hackathon, achievement, general
    published_date = db.Column(db.DateTime, default=datetime.utcnow)
    author_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    
    def __repr__(self):
        return f'<News {self.title}>'

def _schedule_now():
    """Application-local now for schedule columns, with a detached fallback.

    ``app_now_naive()`` reads the timezone from ``current_app`` and therefore
    needs an application context. A detached ``Event`` (unit test, script,
    offline report) has none; falling back to UTC there would reintroduce the
    three-hour boundary error, so the deployment's default fixed offset is used
    instead.
    """
    if has_app_context():
        return app_now_naive()
    return datetime.utcnow() + timedelta(hours=DEFAULT_APP_UTC_OFFSET_HOURS)


class Event(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    event_date = db.Column(db.DateTime, nullable=False)
    ends_at = db.Column(db.DateTime)  # Optional explicit end; see effective_end()
    location = db.Column(db.String(200))
    category = db.Column(db.String(50), default='workshop')  # hackathon, workshop, tech_talk, social_event
    image = db.Column(db.String(200))  # Event banner image
    max_attendees = db.Column(db.Integer)  # Optional capacity limit
    target_audience = db.Column(db.String(20), default='everyone', nullable=False)  # everyone, members, paid_members
    allows_check_in = db.Column(db.Boolean, default=True)  # Enable attendance tracking
    check_in_points = db.Column(db.Integer, default=0)  # Points awarded for attending
    # Lifecycle: 'scheduled' or 'cancelled'. Completed/ongoing/upcoming are
    # derived from the dates so a stored status can never disagree with them.
    status = db.Column(db.String(20), default='scheduled', nullable=False)
    cancelled_reason = db.Column(db.Text)
    organizer_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    organizer = db.relationship('Member', foreign_keys=[organizer_id])

    def effective_end(self):
        """The end used for lifecycle rules.

        Club events rarely record an end time, so an event without one is treated
        as running for two hours from its start. Recording ``ends_at`` overrides
        that default.
        """
        if self.ends_at is not None:
            return self.ends_at
        if self.event_date is None:
            return None
        return self.event_date + timedelta(hours=2)

    def lifecycle_status(self, now=None):
        """Backend-authoritative lifecycle: cancelled wins over every date."""
        if (self.status or 'scheduled') == 'cancelled':
            return 'cancelled'
        if self.event_date is None:
            return 'upcoming'
        now = now or _schedule_now()
        if now < self.event_date:
            return 'upcoming'
        end = self.effective_end()
        if end is not None and now <= end:
            return 'ongoing'
        return 'completed'

    def is_upcoming(self):
        """Whether the (local, naive) ``event_date`` is still ahead of now."""
        return self.event_date > _schedule_now()
    
    def is_ongoing(self):
        """Whether the event started within the last 24 hours."""
        now = _schedule_now()
        time_diff = (self.event_date - now).total_seconds() / 3600  # Hours
        return -24 <= time_diff <= 0
    
    def get_rsvp_stats(self):
        """Get RSVP statistics"""
        total = len(self.rsvps)
        pending = sum(1 for r in self.rsvps if r.status == 'pending')
        approved = sum(1 for r in self.rsvps if r.status == 'approved')
        rejected = sum(1 for r in self.rsvps if r.status == 'rejected')
        return {
            'total': total,
            'pending': pending,
            'approved': approved,
            'rejected': rejected
        }
    
    def __repr__(self):
        return f'<Event {self.title}>'


class EventGallery(db.Model):
    """The mandatory post-event photo task and its review workflow.

    One row per event. ``status`` is the gallery workflow only; the event's own
    lifecycle stays on ``Event`` and the two must be read separately.
    """

    __tablename__ = 'event_gallery'

    id = db.Column(db.Integer, primary_key=True)
    event_id = db.Column(db.Integer, db.ForeignKey('event.id'), nullable=False, unique=True, index=True)
    # awaiting_submission, awaiting_review, changes_requested, published, no_photos
    status = db.Column(db.String(30), default='awaiting_submission', nullable=False)
    submitted_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=True)
    submitted_at = db.Column(db.DateTime)
    reviewed_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=True)
    reviewed_at = db.Column(db.DateTime)
    review_note = db.Column(db.Text)
    no_photos_reason = db.Column(db.Text)
    no_photos_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=True)
    no_photos_at = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    event = db.relationship('Event', backref=db.backref('gallery', uselist=False))
    submitter = db.relationship('User', foreign_keys=[submitted_by])
    reviewer = db.relationship('User', foreign_keys=[reviewed_by])

    def __repr__(self):
        return f'<EventGallery event={self.event_id} {self.status}>'


class EventPhoto(db.Model):
    """A photograph prepared for one event gallery.

    Files live on disk; only the generated name is stored here. Nothing is
    public until the gallery itself is published.
    """

    __tablename__ = 'event_photo'

    id = db.Column(db.Integer, primary_key=True)
    gallery_id = db.Column(db.Integer, db.ForeignKey('event_gallery.id'), nullable=False, index=True)
    filename = db.Column(db.String(160), nullable=False)
    original_name = db.Column(db.String(200))
    caption = db.Column(db.String(200))
    alt_text = db.Column(db.String(200))
    position = db.Column(db.Integer, default=0, nullable=False)
    created_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    gallery = db.relationship('EventGallery', backref=db.backref('photos', lazy='dynamic', order_by='EventPhoto.position, EventPhoto.id'))
    creator = db.relationship('User', foreign_keys=[created_by])

    def __repr__(self):
        return f'<EventPhoto {self.filename}>'


class Project(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    image = db.Column(db.String(200))
    github_link = db.Column(db.String(200))
    demo_link = db.Column(db.String(200))
    technologies = db.Column(db.String(200))  # Comma-separated tech stack
    team_members = db.Column(db.String(200))  # Comma-separated member names
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # New fields for member projects
    member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=True)  # NULL for admin projects
    is_public = db.Column(db.Boolean, default=True)  # Public/private setting
    is_featured = db.Column(db.Boolean, default=False)  # Admin can feature on homepage
    is_admin_project = db.Column(db.Boolean, default=False)  # Distinguish admin vs member projects
    
    def get_technologies_list(self):
        if self.technologies:
            return [tech.strip() for tech in self.technologies.split(',')]
        return []
    
    def get_team_list(self):
        if self.team_members:
            return [member.strip() for member in self.team_members.split(',')]
        return []
    
    def __repr__(self):
        return f'<Project {self.title}>'

class Gallery(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    type = db.Column(db.String(20), nullable=False)  # image or video
    url = db.Column(db.String(200), nullable=False)
    caption = db.Column(db.String(200))
    uploaded_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def __repr__(self):
        return f'<Gallery {self.type}>'

class Technology(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False, unique=True)
    category = db.Column(db.String(50), nullable=False)  # web, mobile, ai, iot, data, other
    description = db.Column(db.Text)
    icon = db.Column(db.String(100))  # Font Awesome icon class
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def __repr__(self):
        return f'<Technology {self.name}>'

class Topic(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    icon = db.Column(db.String(100))  # Font Awesome icon class
    
    def __repr__(self):
        return f'<Topic {self.name}>'

class Newsletter(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120))
    phone = db.Column(db.String(20))
    subscribed_at = db.Column(db.DateTime, default=datetime.utcnow)
    is_active = db.Column(db.Boolean, default=True)
    
    def __repr__(self):
        return f'<Newsletter {self.email or self.phone}>'

class Blog(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    slug = db.Column(db.String(250), unique=True, nullable=False)
    content = db.Column(db.Text, nullable=False)
    excerpt = db.Column(db.Text)
    author_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    category = db.Column(db.String(50), default='general')
    featured_image = db.Column(db.String(200))
    tags = db.Column(db.String(200))  # Comma-separated tags
    is_published = db.Column(db.Boolean, default=False)
    published_date = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    views = db.Column(db.Integer, default=0)
    
    # Relationship
    author = db.relationship('User', backref='blog_posts')
    
    def get_tags_list(self):
        if self.tags:
            return [tag.strip() for tag in self.tags.split(',')]
        return []
    
    def set_tags_list(self, tags_list):
        self.tags = ', '.join(tags_list)
    
    def __repr__(self):
        return f'<Blog {self.title}>'

class RSVP(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    event_id = db.Column(db.Integer, db.ForeignKey('event.id'), nullable=False)
    member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=True)
    status = db.Column(db.String(20), default='pending')  # pending, approved, rejected
    acceptance_code = db.Column(db.String(10), unique=True)
    full_name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), nullable=False)
    phone = db.Column(db.String(20))
    course = db.Column(db.String(100))
    year = db.Column(db.String(20))
    attendee_type = db.Column(db.String(20))  # student, non_student
    study_field = db.Column(db.String(100))
    study_year = db.Column(db.String(20))
    non_student_role = db.Column(db.String(30))  # staff, guest
    dietary_requirements = db.Column(db.Text)
    emergency_contact = db.Column(db.String(100))
    emergency_phone = db.Column(db.String(20))
    additional_notes = db.Column(db.Text)
    submitted_at = db.Column(db.DateTime, default=datetime.utcnow)
    approved_at = db.Column(db.DateTime)
    approved_by = db.Column(db.Integer, db.ForeignKey('user.id'))
    
    # Check-in fields
    checked_in = db.Column(db.Boolean, default=False)
    checked_in_at = db.Column(db.DateTime)
    checked_in_by = db.Column(db.Integer, db.ForeignKey('user.id'))
    
    # Relationships
    event = db.relationship('Event', backref='rsvps')
    member = db.relationship('Member', backref='rsvps')
    approver = db.relationship('User', foreign_keys=[approved_by], backref='approved_rsvps')
    checker = db.relationship('User', foreign_keys=[checked_in_by], backref='checked_in_rsvps')
    
    def generate_acceptance_code(self):
        """Generate a unique acceptance code"""
        import random
        import string
        
        while True:
            code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
            if not RSVP.query.filter_by(acceptance_code=code).first():
                self.acceptance_code = code
                break
    
    def __repr__(self):
        return f'<RSVP {self.full_name} - {self.event.title if self.event else "Unknown Event"}>'


class RewardTransaction(db.Model):
    """Track reward points awarded or deducted from members"""
    id = db.Column(db.Integer, primary_key=True)
    member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=False)
    points = db.Column(db.Integer, nullable=False)  # Positive for awards, negative for deductions
    transaction_type = db.Column(db.String(50), nullable=False)  # 'manual', 'event_checkin', 'achievement', etc.
    reason = db.Column(db.Text, nullable=False)  # Description of why points were awarded/deducted
    event_id = db.Column(db.Integer, db.ForeignKey('event.id'), nullable=True)  # If related to an event
    admin_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)  # Admin who made the transaction
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    admin = db.relationship('User', backref='reward_transactions')
    event = db.relationship('Event', backref='reward_transactions')
    
    def __repr__(self):
        return f'<RewardTransaction {self.member_id}: {self.points} points>'


class Trophy(db.Model):
    """Define achievement levels and trophies"""
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False, unique=True)
    description = db.Column(db.Text)
    points_required = db.Column(db.Integer, nullable=False)
    icon = db.Column(db.String(100))  # Font Awesome icon class or emoji
    display_order = db.Column(db.Integer, default=0)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    member_trophies = db.relationship('MemberTrophy', backref='trophy', lazy='dynamic')
    
    def __repr__(self):
        return f'<Trophy {self.name}: {self.points_required} points>'


class MemberTrophy(db.Model):
    """Track which members have earned which trophies"""
    id = db.Column(db.Integer, primary_key=True)
    member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=False)
    trophy_id = db.Column(db.Integer, db.ForeignKey('trophy.id'), nullable=False)
    earned_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Unique constraint: member can only earn each trophy once
    __table_args__ = (db.UniqueConstraint('member_id', 'trophy_id', name='_member_trophy_uc'),)
    
    def __repr__(self):
        return f'<MemberTrophy {self.member_id} - {self.trophy_id}>'


class MembershipPayment(db.Model):
    """Track membership fee payments"""
    id = db.Column(db.Integer, primary_key=True)
    member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    payment_date = db.Column(db.Date, nullable=False)  # When payment was made
    start_date = db.Column(db.Date, nullable=False)  # Membership period start
    end_date = db.Column(db.Date, nullable=False)  # Membership period end
    payment_method = db.Column(db.String(50))  # cash, bank_transfer, mobile_money, etc.
    notes = db.Column(db.Text)  # Additional notes about the payment
    recorded_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)  # Admin who recorded payment
    financial_period_id = db.Column(db.Integer, db.ForeignKey('financial_period.id'), nullable=True)  # Link to financial period
    # Subscription lifecycle. Admin-recorded payments are verified immediately;
    # member submissions start pending and only grant Premium once an
    # administrator verifies them.
    status = db.Column(
        db.String(20), nullable=False, default='verified', server_default='verified'
    )  # pending, verified, rejected
    plan = db.Column(
        db.String(20), nullable=False, default='premium', server_default='premium'
    )
    semester = db.Column(db.String(80))
    reference = db.Column(db.String(80))
    proof_path = db.Column(db.String(255))
    source = db.Column(
        db.String(20), nullable=False, default='admin', server_default='admin'
    )  # admin or member
    verified_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=True)
    verified_at = db.Column(db.DateTime, nullable=True)
    rejection_reason = db.Column(db.Text, nullable=True)
    # Mobile-money claim fields. ``provider`` names the configured channel and
    # ``received_transaction_id`` links the one independent payment that funded
    # this subscription; the unique constraint keeps it single-use.
    provider = db.Column(db.String(40))
    claim_type = db.Column(db.String(20))  # transaction_id, screenshot, receipt
    evidence_path = db.Column(db.String(255))  # private, never under static/
    received_transaction_id = db.Column(
        db.Integer, db.ForeignKey('received_transaction.id'), nullable=True, unique=True
    )
    matched_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    recorder = db.relationship('User', foreign_keys=[recorded_by], backref='recorded_payments')
    verifier = db.relationship('User', foreign_keys=[verified_by])
    
    def is_verified(self):
        return self.status == 'verified'

    def is_active(self):
        """Check if a verified payment period is currently active"""
        if not self.is_verified():
            return False
        today = datetime.utcnow().date()
        return self.start_date <= today <= self.end_date
    
    def is_expired(self):
        """Check if payment period has expired"""
        today = datetime.utcnow().date()
        return today > self.end_date
    
    def days_remaining(self):
        """Get number of days remaining (negative if expired)"""
        today = datetime.utcnow().date()
        return (self.end_date - today).days
    
    def __repr__(self):
        return f'<MembershipPayment {self.member_id}: Tsh {self.amount} ({self.start_date} to {self.end_date})>'


class SystemSettings(db.Model):
    """Store system-wide settings"""
    id = db.Column(db.Integer, primary_key=True)
    setting_key = db.Column(db.String(100), unique=True, nullable=False)
    setting_value = db.Column(db.Text, nullable=False)
    description = db.Column(db.Text)  # What this setting controls
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    updated_by = db.Column(db.Integer, db.ForeignKey('user.id'))
    
    # Relationships
    updater = db.relationship('User', backref='system_settings_updates')
    
    @staticmethod
    def get_setting(key, default=None):
        """Get a setting value by key"""
        setting = SystemSettings.query.filter_by(setting_key=key).first()
        return setting.setting_value if setting else default
    
    @staticmethod
    def set_setting(key, value, description=None, user_id=None):
        """Set or update a setting value"""
        setting = SystemSettings.query.filter_by(setting_key=key).first()
        if setting:
            setting.setting_value = value
            setting.updated_by = user_id
            if description:
                setting.description = description
        else:
            setting = SystemSettings(
                setting_key=key,
                setting_value=value,
                description=description,
                updated_by=user_id
            )
            db.session.add(setting)
        return setting

    @staticmethod
    def get_secret_setting(key, default=None):
        raw = SystemSettings.get_setting(key, None)
        if raw is None:
            return default
        return decrypt_secret_value(raw, default=default if default is not None else '')

    @staticmethod
    def set_secret_setting(key, value, description=None, user_id=None):
        encrypted = encrypt_secret_value(value)
        return SystemSettings.set_setting(key, encrypted, description=description, user_id=user_id)
    
    def __repr__(self):
        return f'<SystemSettings {self.setting_key}: {self.setting_value}>'


class FinancialPeriod(db.Model):
    """Track financial periods for club leadership terms"""
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    start_date = db.Column(db.Date, nullable=False)
    end_date = db.Column(db.Date, nullable=False)
    status = db.Column(db.String(20), default='open')  # open, closed
    description = db.Column(db.Text)
    
    # Audit fields
    opened_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    opened_at = db.Column(db.DateTime, default=datetime.utcnow)
    closed_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=True)
    closed_at = db.Column(db.DateTime, nullable=True)
    
    # Relationships
    opener = db.relationship('User', foreign_keys=[opened_by], backref='opened_periods')
    closer = db.relationship('User', foreign_keys=[closed_by], backref='closed_periods')
    transactions = db.relationship('FinancialTransaction', backref='financial_period', lazy='dynamic')
    membership_payments = db.relationship('MembershipPayment', backref='financial_period', lazy='dynamic')
    
    def is_open(self):
        """Check if period is currently open"""
        return self.status == 'open'
    
    def is_closed(self):
        """Check if period is closed"""
        return self.status == 'closed'
    
    def get_total_revenue(self):
        """Calculate total revenue for this period"""
        total = db.session.query(db.func.sum(FinancialTransaction.amount)).filter(
            FinancialTransaction.financial_period_id == self.id,
            FinancialTransaction.transaction_type == 'revenue'
        ).scalar()
        return total or 0
    
    def get_total_expenses(self):
        """Calculate total expenses for this period"""
        total = db.session.query(db.func.sum(FinancialTransaction.amount)).filter(
            FinancialTransaction.financial_period_id == self.id,
            FinancialTransaction.transaction_type == 'expense'
        ).scalar()
        return total or 0
    
    def get_net_balance(self):
        """Calculate net balance (revenue - expenses)"""
        return self.get_total_revenue() - self.get_total_expenses()
    
    def get_transaction_count(self):
        """Get total number of transactions in this period"""
        return self.transactions.count()
    
    def __repr__(self):
        return f'<FinancialPeriod {self.name}: {self.start_date} to {self.end_date}>'


class FinancialCategory(db.Model):
    """Categories for financial transactions"""
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    type = db.Column(db.String(20), nullable=False)  # revenue, expense
    description = db.Column(db.Text)
    is_active = db.Column(db.Boolean, default=True)
    is_builtin = db.Column(db.Boolean, default=False)  # Built-in categories cannot be deleted
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    transactions = db.relationship('FinancialTransaction', backref='category', lazy='dynamic')
    
    def get_transaction_count(self):
        """Get number of transactions using this category"""
        return self.transactions.count()
    
    def get_total_amount(self):
        """Get total amount for this category"""
        total = db.session.query(db.func.sum(FinancialTransaction.amount)).filter(
            FinancialTransaction.category_id == self.id
        ).scalar()
        return total or 0
    
    def __repr__(self):
        return f'<FinancialCategory {self.name} ({self.type})>'


class FinancialTransaction(db.Model):
    """Track all financial transactions"""
    id = db.Column(db.Integer, primary_key=True)
    financial_period_id = db.Column(db.Integer, db.ForeignKey('financial_period.id'), nullable=False)
    category_id = db.Column(db.Integer, db.ForeignKey('financial_category.id'), nullable=False)
    transaction_type = db.Column(db.String(20), nullable=False)  # revenue, expense
    amount = db.Column(db.Float, nullable=False)
    transaction_date = db.Column(db.Date, nullable=False)
    description = db.Column(db.String(200), nullable=False)
    notes = db.Column(db.Text)
    
    # Reference linking (optional)
    reference_type = db.Column(db.String(50), nullable=True)  # payment, event, manual
    reference_id = db.Column(db.Integer, nullable=True)  # Links to MembershipPayment or other records
    
    # Audit fields
    recorded_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    recorder = db.relationship('User', backref='recorded_transactions')
    
    def is_revenue(self):
        """Check if this is a revenue transaction"""
        return self.transaction_type == 'revenue'
    
    def is_expense(self):
        """Check if this is an expense transaction"""
        return self.transaction_type == 'expense'
    
    def get_reference_object(self):
        """Get the referenced object if any"""
        if not self.reference_type or not self.reference_id:
            return None
        
        if self.reference_type == 'payment':
            return MembershipPayment.query.get(self.reference_id)
        # Add more reference types as needed
        
        return None
    
    def __repr__(self):
        return f'<FinancialTransaction {self.description}: Tsh {self.amount} ({self.transaction_type})>'


# Competitions
class CompetitionSponsor(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False, unique=True)
    website = db.Column(db.String(200))
    logo = db.Column(db.String(200))
    description = db.Column(db.Text)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f'<CompetitionSponsor {self.name}>'


class Competition(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(100), nullable=False)
    frequency = db.Column(db.String(20), nullable=False)  # weekly, monthly
    level = db.Column(db.Integer, nullable=False)  # 1, 2, 3
    status = db.Column(db.String(20), default='draft')  # draft, published, judging, finalized, archived

    eligibility_rule = db.Column(db.String(20), default='default')  # default, custom
    eligibility_years = db.Column(db.String(100))  # comma-separated years for custom eligibility
    requires_paid_membership = db.Column(db.Boolean, default=False)

    submission_type = db.Column(db.String(20), nullable=False)  # video, github, report, link
    submission_max_mb = db.Column(db.Integer, default=10)

    starts_at = db.Column(db.DateTime, nullable=False)
    ends_at = db.Column(db.DateTime, nullable=False)

    assessment_mode = db.Column(db.String(20), default='online')  # online, physical
    assessment_instructions = db.Column(db.Text)
    assessment_link = db.Column(db.String(200))
    assessment_location = db.Column(db.String(200))
    assessment_date = db.Column(db.DateTime)

    created_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    creator = db.relationship('User', backref='competitions_created')
    judges = db.relationship('CompetitionJudge', backref='competition', lazy='dynamic')
    criteria = db.relationship('CompetitionCriteria', backref='competition', lazy='dynamic')
    submissions = db.relationship('CompetitionSubmission', backref='competition', lazy='dynamic')
    rewards = db.relationship('CompetitionReward', backref='competition', lazy='dynamic')
    sponsors = db.relationship('CompetitionSponsorLink', backref='competition', lazy='dynamic')
    enrollments = db.relationship('CompetitionEnrollment', backref='competition', lazy='dynamic')

    def is_open(self):
        now = datetime.now()
        return self.starts_at <= now <= self.ends_at and self.status in ['published', 'judging']

    def get_default_years(self):
        if self.level == 1:
            return ['Year 1']
        if self.level == 2:
            return ['Year 1', 'Year 2']
        return ['Year 1', 'Year 2', 'Year 3']

    def get_allowed_years(self):
        if self.eligibility_rule == 'custom' and self.eligibility_years:
            return [y.strip() for y in self.eligibility_years.split(',') if y.strip()]
        return self.get_default_years()

    def __repr__(self):
        return f'<Competition {self.title}>'


class CompetitionSponsorLink(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    competition_id = db.Column(db.Integer, db.ForeignKey('competition.id'), nullable=False)
    sponsor_id = db.Column(db.Integer, db.ForeignKey('competition_sponsor.id'), nullable=False)
    is_primary = db.Column(db.Boolean, default=False)
    display_order = db.Column(db.Integer, default=0)

    sponsor = db.relationship('CompetitionSponsor', backref='competition_links')

    __table_args__ = (db.UniqueConstraint('competition_id', 'sponsor_id', name='_competition_sponsor_uc'),)


class CompetitionJudge(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    competition_id = db.Column(db.Integer, db.ForeignKey('competition.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    is_chair = db.Column(db.Boolean, default=False)
    is_active = db.Column(db.Boolean, default=True)
    assigned_at = db.Column(db.DateTime, default=datetime.utcnow)

    judge = db.relationship('User', backref='competition_judging')

    __table_args__ = (db.UniqueConstraint('competition_id', 'user_id', name='_competition_judge_uc'),)


class CompetitionCriteria(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    competition_id = db.Column(db.Integer, db.ForeignKey('competition.id'), nullable=False)
    name = db.Column(db.String(120), nullable=False)
    description = db.Column(db.Text)
    max_points = db.Column(db.Integer, default=10)
    weight_percent = db.Column(db.Integer, default=0)  # total 100 across criteria
    is_visible_to_members = db.Column(db.Boolean, default=True, nullable=False)

    __table_args__ = (db.UniqueConstraint('competition_id', 'name', name='_competition_criteria_uc'),)


class CompetitionSubmission(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    competition_id = db.Column(db.Integer, db.ForeignKey('competition.id'), nullable=False)
    member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=False)
    submission_type = db.Column(db.String(20), nullable=False)
    submission_value = db.Column(db.String(255), nullable=False)  # file path or URL
    submitted_at = db.Column(db.DateTime, default=datetime.utcnow)
    status = db.Column(db.String(20), default='submitted')  # submitted, reviewed, disqualified

    total_score = db.Column(db.Float, default=0)
    bonus_points = db.Column(db.Float, default=0)
    final_score = db.Column(db.Float, default=0)
    rank = db.Column(db.Integer)
    points_awarded = db.Column(db.Integer, default=0)
    is_winner = db.Column(db.Boolean, default=False)

    member = db.relationship('Member', backref='competition_submissions')
    scores = db.relationship('CompetitionScore', backref='submission', lazy='dynamic')

    __table_args__ = (db.UniqueConstraint('competition_id', 'member_id', name='_competition_submission_uc'),)


class CompetitionScore(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    submission_id = db.Column(db.Integer, db.ForeignKey('competition_submission.id'), nullable=False)
    judge_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    criteria_id = db.Column(db.Integer, db.ForeignKey('competition_criteria.id'), nullable=False)
    score = db.Column(db.Float, default=0)
    comment = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    judge = db.relationship('User', backref='competition_scores')
    criteria = db.relationship('CompetitionCriteria')

    __table_args__ = (db.UniqueConstraint('submission_id', 'judge_id', 'criteria_id', name='_competition_score_uc'),)


class CompetitionReward(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    competition_id = db.Column(db.Integer, db.ForeignKey('competition.id'), nullable=False)
    reward_type = db.Column(db.String(20), default='position')  # position, percent
    rank_from = db.Column(db.Integer)
    rank_to = db.Column(db.Integer)
    percent = db.Column(db.Integer)
    points = db.Column(db.Integer, default=0)
    prize_title = db.Column(db.String(150))
    prize_description = db.Column(db.Text)


class CompetitionWinner(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    competition_id = db.Column(db.Integer, db.ForeignKey('competition.id'), nullable=False)
    member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=False)
    level = db.Column(db.Integer, nullable=False)
    rank = db.Column(db.Integer, nullable=False)
    points_awarded = db.Column(db.Integer, default=0)
    prize_title = db.Column(db.String(150))
    prize_description = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    member = db.relationship('Member', backref='competition_wins')
    competition = db.relationship('Competition', backref='winners')


class CompetitionGuard(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    competition_id = db.Column(db.Integer, db.ForeignKey('competition.id'), nullable=False)
    member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=False)
    level = db.Column(db.Integer, nullable=False)
    week_start = db.Column(db.Date, nullable=False)
    week_end = db.Column(db.Date, nullable=False)
    title = db.Column(db.String(150))
    work_link = db.Column(db.String(255))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    member = db.relationship('Member', backref='competition_guards')
    competition = db.relationship('Competition', backref='guards')


class CompetitionEnrollment(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    competition_id = db.Column(db.Integer, db.ForeignKey('competition.id'), nullable=False)
    member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=False)
    status = db.Column(db.String(20), default='enrolled')  # enrolled, disqualified, withdrawn
    disqualified_reason = db.Column(db.Text)
    disqualified_by = db.Column(db.Integer, db.ForeignKey('user.id'))
    disqualified_at = db.Column(db.DateTime)
    admin_notice = db.Column(db.Text)
    admin_notice_by = db.Column(db.Integer, db.ForeignKey('user.id'))
    admin_notice_at = db.Column(db.DateTime)
    # Local wall-clock, like the other schedule/record columns a member sees.
    # ``_schedule_now`` falls back to the deployment offset when there is no
    # application context, so a detached insert never lands in UTC.
    enrolled_at = db.Column(db.DateTime, default=_schedule_now)

    member = db.relationship('Member', backref='competition_enrollments')
    disqualifier = db.relationship('User', foreign_keys=[disqualified_by], backref='competition_disqualifications')
    notice_author = db.relationship('User', foreign_keys=[admin_notice_by], backref='competition_notices_sent')

    __table_args__ = (db.UniqueConstraint('competition_id', 'member_id', name='_competition_enrollment_uc'),)


class CompetitionTeamEnrollment(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    competition_id = db.Column(db.Integer, db.ForeignKey('competition.id'), nullable=False)
    team_id = db.Column(db.Integer, db.ForeignKey('team.id'), nullable=False)
    leader_member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=False)
    status = db.Column(db.String(20), default='enrolled')  # enrolled, disqualified, withdrawn
    enrolled_at = db.Column(db.DateTime, default=datetime.utcnow)
    disqualified_reason = db.Column(db.Text)
    disqualified_by = db.Column(db.Integer, db.ForeignKey('user.id'))
    disqualified_at = db.Column(db.DateTime)
    admin_notice = db.Column(db.Text)
    admin_notice_by = db.Column(db.Integer, db.ForeignKey('user.id'))
    admin_notice_at = db.Column(db.DateTime)

    competition = db.relationship('Competition', backref='team_enrollments')
    team = db.relationship('Team', backref='competition_enrollments')
    leader_member = db.relationship('Member', foreign_keys=[leader_member_id], backref='competition_team_leads')
    disqualifier = db.relationship('User', foreign_keys=[disqualified_by], backref='competition_team_disqualifications')
    notice_author = db.relationship('User', foreign_keys=[admin_notice_by], backref='competition_team_notices_sent')
    members = db.relationship('CompetitionTeamEnrollmentMember', backref='enrollment', lazy='dynamic', cascade='all, delete-orphan')
    submissions = db.relationship('CompetitionTeamSubmission', backref='enrollment', lazy='dynamic', cascade='all, delete-orphan')

    __table_args__ = (db.UniqueConstraint('competition_id', 'team_id', name='_competition_team_enrollment_uc'),)


class CompetitionTeamEnrollmentMember(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    enrollment_id = db.Column(db.Integer, db.ForeignKey('competition_team_enrollment.id'), nullable=False)
    member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=False)
    added_at = db.Column(db.DateTime, default=datetime.utcnow)

    member = db.relationship('Member', backref='competition_team_enrollment_snapshots')
    __table_args__ = (db.UniqueConstraint('enrollment_id', 'member_id', name='_competition_team_enrollment_member_uc'),)


class CompetitionTeamSubmission(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    competition_id = db.Column(db.Integer, db.ForeignKey('competition.id'), nullable=False)
    enrollment_id = db.Column(db.Integer, db.ForeignKey('competition_team_enrollment.id'), nullable=False)
    team_id = db.Column(db.Integer, db.ForeignKey('team.id'), nullable=False)
    submitted_by_member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=False)
    submission_type = db.Column(db.String(20), nullable=False)
    submission_value = db.Column(db.String(255), nullable=False)
    submitted_at = db.Column(db.DateTime, default=datetime.utcnow)
    status = db.Column(db.String(20), default='submitted')  # submitted, reviewed, disqualified
    total_score = db.Column(db.Float, default=0)
    bonus_points = db.Column(db.Float, default=0)
    final_score = db.Column(db.Float, default=0)
    rank = db.Column(db.Integer)
    points_awarded = db.Column(db.Integer, default=0)
    is_winner = db.Column(db.Boolean, default=False)

    competition = db.relationship('Competition', backref='team_submissions')
    team = db.relationship('Team', backref='competition_submissions')
    submitted_by_member = db.relationship('Member', foreign_keys=[submitted_by_member_id], backref='competition_team_submissions_authored')
    scores = db.relationship('CompetitionTeamScore', backref='submission', lazy='dynamic', cascade='all, delete-orphan')

    __table_args__ = (db.UniqueConstraint('competition_id', 'team_id', name='_competition_team_submission_uc'),)


class CompetitionTeamScore(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    submission_id = db.Column(db.Integer, db.ForeignKey('competition_team_submission.id'), nullable=False)
    judge_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    criteria_id = db.Column(db.Integer, db.ForeignKey('competition_criteria.id'), nullable=False)
    score = db.Column(db.Float, default=0)
    comment = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    judge = db.relationship('User', backref='competition_team_scores')
    criteria = db.relationship('CompetitionCriteria')
    __table_args__ = (db.UniqueConstraint('submission_id', 'judge_id', 'criteria_id', name='_competition_team_score_uc'),)


class TeamCompetitionPoint(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    team_id = db.Column(db.Integer, db.ForeignKey('team.id'), nullable=False)
    competition_id = db.Column(db.Integer, db.ForeignKey('competition.id'), nullable=False)
    points = db.Column(db.Integer, default=0, nullable=False)
    awarded_at = db.Column(db.DateTime, default=datetime.utcnow)

    team = db.relationship('Team', backref='competition_point_transactions')
    competition = db.relationship('Competition', backref='team_points_awarded')
    __table_args__ = (db.UniqueConstraint('team_id', 'competition_id', name='_team_competition_point_uc'),)


# Sessions
class SessionWeek(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(150))
    week_start = db.Column(db.Date, nullable=False)
    week_end = db.Column(db.Date, nullable=False)
    status = db.Column(db.String(20), default='draft')  # draft, published, archived
    published_at = db.Column(db.DateTime)
    published_by = db.Column(db.Integer, db.ForeignKey('user.id'))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    publisher = db.relationship('User', backref='session_weeks_published')
    sessions = db.relationship('SessionSchedule', backref='week', lazy='dynamic')

    def __repr__(self):
        return f'<SessionWeek {self.week_start} - {self.week_end}>'


class SessionSchedule(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    week_id = db.Column(db.Integer, db.ForeignKey('session_week.id'), nullable=False)
    session_date = db.Column(db.Date, nullable=False)
    day_of_week = db.Column(db.Integer, nullable=False)  # 0=Mon ... 6=Sun
    start_time = db.Column(db.Time, nullable=False)
    topic = db.Column(db.String(200), nullable=False)
    category = db.Column(db.String(80), nullable=False)
    mode = db.Column(db.String(20), default='online')  # online, physical
    meeting_link = db.Column(db.String(255))
    location = db.Column(db.String(200))
    teaching_minutes = db.Column(db.Integer, default=60)
    questions_minutes = db.Column(db.Integer, default=15)
    instructor_user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    status = db.Column(db.String(20), default='scheduled')  # scheduled, completed, cancelled
    created_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    instructor = db.relationship('User', foreign_keys=[instructor_user_id], backref='instructed_sessions')
    creator = db.relationship('User', foreign_keys=[created_by], backref='sessions_created')
    reports = db.relationship('SessionReport', backref='session', lazy='dynamic')

    def get_end_datetime(self):
        total_minutes = (self.teaching_minutes or 0) + (self.questions_minutes or 0)
        return datetime.combine(self.session_date, self.start_time) + timedelta(minutes=total_minutes)

    def __repr__(self):
        return f'<SessionSchedule {self.topic} on {self.session_date}>'


class SessionReport(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    session_id = db.Column(db.Integer, db.ForeignKey('session_schedule.id'), nullable=False)
    instructor_user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    winner_username = db.Column(db.String(120))
    winner_user_id = db.Column(db.Integer, db.ForeignKey('user.id'))
    participant_count = db.Column(db.Integer, default=0)
    status = db.Column(db.String(20), default='pending')  # pending, approved, rejected
    notes = db.Column(db.Text)
    submitted_at = db.Column(db.DateTime, default=datetime.utcnow)
    approved_at = db.Column(db.DateTime)
    approved_by = db.Column(db.Integer, db.ForeignKey('user.id'))
    points_awarded = db.Column(db.Integer, default=0)

    instructor = db.relationship('User', foreign_keys=[instructor_user_id], backref='session_reports')
    winner = db.relationship('User', foreign_keys=[winner_user_id], backref='session_wins')
    approver = db.relationship('User', foreign_keys=[approved_by], backref='session_reports_approved')

    __table_args__ = (db.UniqueConstraint('session_id', 'instructor_user_id', name='_session_report_uc'),)


# Teams
class Team(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), unique=True, nullable=False)
    description = db.Column(db.Text)
    rating = db.Column(db.Integer, default=0)  # 0-5
    created_by_member_id = db.Column(db.Integer, db.ForeignKey('member.id'))
    total_points = db.Column(db.Integer, default=0)
    is_open = db.Column(db.Boolean, default=True)
    is_suspended = db.Column(db.Boolean, default=False)
    suspension_reason = db.Column(db.Text)
    suspended_at = db.Column(db.DateTime)
    suspended_by_user_id = db.Column(db.Integer, db.ForeignKey('user.id'))
    admin_notice = db.Column(db.Text)
    admin_notice_at = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    members = db.relationship('TeamMember', backref='team', lazy='dynamic')
    creator = db.relationship('Member', backref='teams_created', foreign_keys=[created_by_member_id])
    suspended_by_user = db.relationship('User', backref='teams_suspended', foreign_keys=[suspended_by_user_id])

    def approved_members(self):
        return self.members.filter_by(status='approved')

    def leader_membership(self):
        return self.members.filter_by(is_leader=True, status='approved').first()

    def leader(self):
        lm = self.leader_membership()
        return lm.member if lm else None

    def __repr__(self):
        return f'<Team {self.name}>'


class TeamMember(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    team_id = db.Column(db.Integer, db.ForeignKey('team.id'), nullable=False)
    member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=False)
    is_leader = db.Column(db.Boolean, default=False)
    status = db.Column(db.String(20), default='approved')  # pending, approved, rejected
    requested_at = db.Column(db.DateTime, default=datetime.utcnow)
    approved_at = db.Column(db.DateTime)
    approved_by_member_id = db.Column(db.Integer, db.ForeignKey('member.id'))
    joined_at = db.Column(db.DateTime, default=datetime.utcnow)

    member = db.relationship('Member', foreign_keys=[member_id], backref='team_memberships')
    approver = db.relationship('Member', foreign_keys=[approved_by_member_id], backref='team_memberships_approved')

    __table_args__ = (db.UniqueConstraint('team_id', 'member_id', name='_team_member_uc'),)


# Quiz System
class Quiz(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    field_of_study = db.Column(db.String(80), nullable=False)
    topic = db.Column(db.String(200), nullable=False)
    generation_meta_json = db.Column(db.Text)
    total_questions = db.Column(db.Integer, nullable=False, default=10)
    mcq_count = db.Column(db.Integer, nullable=False, default=8)
    tf_count = db.Column(db.Integer, nullable=False, default=2)
    duration_minutes = db.Column(db.Integer, nullable=False, default=30)
    status = db.Column(db.String(20), nullable=False, default='draft')  # draft,generating,ready,pending_approval,approved,published,archived
    visibility = db.Column(db.String(20), nullable=False, default='members')  # members or hidden
    provider_used = db.Column(db.String(30))
    provider_job_id = db.Column(db.String(120))
    generation_error = db.Column(db.Text)
    generation_started_at = db.Column(db.DateTime)
    generation_completed_at = db.Column(db.DateTime)
    submitted_for_approval_at = db.Column(db.DateTime)
    approved_at = db.Column(db.DateTime)
    approved_by_user_id = db.Column(db.Integer, db.ForeignKey('user.id'))
    scheduled_start_at = db.Column(db.DateTime)
    published_at = db.Column(db.DateTime)
    created_by_user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    created_by = db.relationship('User', foreign_keys=[created_by_user_id], backref='quizzes_created')
    approved_by = db.relationship('User', foreign_keys=[approved_by_user_id], backref='quizzes_approved')
    resources = db.relationship('QuizResource', backref='quiz', lazy='dynamic', cascade='all, delete-orphan')
    questions = db.relationship('QuizQuestion', backref='quiz', lazy='dynamic', cascade='all, delete-orphan')
    attempts = db.relationship('QuizAttempt', backref='quiz', lazy='dynamic', cascade='all, delete-orphan')
    leaderboard_rows = db.relationship('QuizLeaderboard', backref='quiz', lazy='dynamic', cascade='all, delete-orphan')


class QuizResource(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    quiz_id = db.Column(db.Integer, db.ForeignKey('quiz.id'), nullable=False)
    title = db.Column(db.String(180))
    file_path = db.Column(db.String(255), nullable=False)
    uploaded_by_user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    uploaded_at = db.Column(db.DateTime, default=datetime.utcnow)

    uploader = db.relationship('User', backref='quiz_resources_uploaded')


class QuizQuestion(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    quiz_id = db.Column(db.Integer, db.ForeignKey('quiz.id'), nullable=False)
    order_index = db.Column(db.Integer, nullable=False, default=1)
    question_type = db.Column(db.String(20), nullable=False)  # mcq,true_false
    scenario = db.Column(db.Text, nullable=False)
    question_text = db.Column(db.Text, nullable=False)
    explanation = db.Column(db.Text)
    difficulty = db.Column(db.String(20), default='medium')
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    options = db.relationship('QuizOption', backref='question', lazy='dynamic', cascade='all, delete-orphan')
    answers = db.relationship('QuizAttemptAnswer', backref='question', lazy='dynamic')

    __table_args__ = (
        db.UniqueConstraint('quiz_id', 'order_index', name='uq_quiz_question_order'),
    )


class QuizOption(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    question_id = db.Column(db.Integer, db.ForeignKey('quiz_question.id'), nullable=False)
    option_key = db.Column(db.String(8), nullable=False)  # A,B,C,D or T,F
    option_text = db.Column(db.Text, nullable=False)
    is_correct = db.Column(db.Boolean, nullable=False, default=False)

    __table_args__ = (
        db.UniqueConstraint('question_id', 'option_key', name='uq_quiz_option_key'),
    )


class QuizAttempt(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    quiz_id = db.Column(db.Integer, db.ForeignKey('quiz.id'), nullable=False)
    member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=False)
    status = db.Column(db.String(20), nullable=False, default='in_progress')  # in_progress,submitted,timed_out,auto_submitted
    started_at = db.Column(db.DateTime, default=datetime.utcnow)
    submitted_at = db.Column(db.DateTime)
    expires_at = db.Column(db.DateTime, nullable=False)
    score = db.Column(db.Float, default=0)
    correct_count = db.Column(db.Integer, default=0)
    total_count = db.Column(db.Integer, default=0)
    violation_count = db.Column(db.Integer, default=0)
    tab_switch_count = db.Column(db.Integer, default=0)
    blur_count = db.Column(db.Integer, default=0)
    paste_attempt_count = db.Column(db.Integer, default=0)
    inactivity_count = db.Column(db.Integer, default=0)
    confidence_factor = db.Column(db.Float, default=1.0)
    confidence_adjusted_score = db.Column(db.Float, default=0)
    auto_submit_reason = db.Column(db.String(80))
    random_seed = db.Column(db.String(64))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    member = db.relationship('Member', backref='quiz_attempts')
    answers = db.relationship('QuizAttemptAnswer', backref='attempt', lazy='dynamic', cascade='all, delete-orphan')
    violations = db.relationship('QuizViolation', backref='attempt', lazy='dynamic', cascade='all, delete-orphan')
    leaderboard_row = db.relationship('QuizLeaderboard', backref='attempt', uselist=False)

    __table_args__ = (
        db.UniqueConstraint('quiz_id', 'member_id', name='uq_quiz_member_attempt'),
    )


class QuizAttemptAnswer(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    attempt_id = db.Column(db.Integer, db.ForeignKey('quiz_attempt.id'), nullable=False)
    question_id = db.Column(db.Integer, db.ForeignKey('quiz_question.id'), nullable=False)
    selected_option_id = db.Column(db.Integer, db.ForeignKey('quiz_option.id'))
    is_correct = db.Column(db.Boolean, default=False)
    time_spent_seconds = db.Column(db.Integer, default=0)
    submitted_at = db.Column(db.DateTime, default=datetime.utcnow)

    selected_option = db.relationship('QuizOption', backref='selected_in_answers')

    __table_args__ = (
        db.UniqueConstraint('attempt_id', 'question_id', name='uq_attempt_question_answer'),
    )


class QuizViolation(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    attempt_id = db.Column(db.Integer, db.ForeignKey('quiz_attempt.id'), nullable=False)
    violation_type = db.Column(db.String(30), nullable=False)  # tab_switch,blur,paste,inactivity
    details = db.Column(db.Text)
    occurred_at = db.Column(db.DateTime, default=datetime.utcnow)


class QuizLeaderboard(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    quiz_id = db.Column(db.Integer, db.ForeignKey('quiz.id'), nullable=False)
    attempt_id = db.Column(db.Integer, db.ForeignKey('quiz_attempt.id'), nullable=False, unique=True)
    member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=False)
    rank = db.Column(db.Integer, nullable=False)
    score = db.Column(db.Float, nullable=False, default=0)
    points_awarded = db.Column(db.Integer, nullable=False, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    member = db.relationship('Member', backref='quiz_leaderboard_rows')
    __table_args__ = (
        db.UniqueConstraint('quiz_id', 'member_id', name='uq_quiz_member_leaderboard'),
        db.UniqueConstraint('quiz_id', 'rank', name='uq_quiz_rank'),
    )


class QuizReminderPreference(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=False, unique=True)
    is_enabled = db.Column(db.Boolean, default=False, nullable=False)
    is_blocked = db.Column(db.Boolean, default=False, nullable=False)
    consecutive_missed_count = db.Column(db.Integer, default=0, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    member = db.relationship('Member', backref='quiz_reminder_preference')


class QuizReminderNotification(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    quiz_id = db.Column(db.Integer, db.ForeignKey('quiz.id'), nullable=False)
    member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=False)
    notified_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    sms_sent = db.Column(db.Boolean, default=False, nullable=False)
    participation_checked = db.Column(db.Boolean, default=False, nullable=False)
    did_participate = db.Column(db.Boolean)
    checked_at = db.Column(db.DateTime)

    quiz = db.relationship('Quiz', backref='reminder_notifications')
    member = db.relationship('Member', backref='quiz_reminder_notifications')

    __table_args__ = (
        db.UniqueConstraint('quiz_id', 'member_id', name='uq_quiz_reminder_quiz_member'),
    )


class NotificationBatch(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    sender_user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    title = db.Column(db.String(180), nullable=False)
    message = db.Column(db.Text, nullable=False)
    audience_type = db.Column(db.String(20), nullable=False, default='group')  # group, individual
    filters_json = db.Column(db.Text)
    recipient_count = db.Column(db.Integer, default=0, nullable=False)
    sms_sent_count = db.Column(db.Integer, default=0, nullable=False)
    sms_failed_count = db.Column(db.Integer, default=0, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    sender = db.relationship('User', backref='notification_batches')
    recipients = db.relationship('MemberNotification', backref='batch', lazy='dynamic', cascade='all, delete-orphan')

    def get_filters(self):
        if not self.filters_json:
            return {}
        try:
            return json.loads(self.filters_json)
        except Exception:
            return {}

    def set_filters(self, payload):
        self.filters_json = json.dumps(payload or {})


class MemberNotification(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    batch_id = db.Column(db.Integer, db.ForeignKey('notification_batch.id'), nullable=False)
    member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=False)
    title = db.Column(db.String(180), nullable=False)
    message = db.Column(db.Text, nullable=False)
    sms_sent = db.Column(db.Boolean, default=False, nullable=False)
    sms_sent_at = db.Column(db.DateTime)
    is_read = db.Column(db.Boolean, default=False, nullable=False)
    read_at = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    member = db.relationship('Member', backref='notifications')

    __table_args__ = (
        db.UniqueConstraint('batch_id', 'member_id', name='uq_notification_batch_member'),
    )


# ---------------------------------------------------------------------------
# Social graph (Phase 10). Additive tables; no existing table is modified.
# ``member.id`` is the identity here: the social graph is between member
# profiles, not accounts, so staff accounts without a member row cannot take
# part.
# ---------------------------------------------------------------------------


class MemberFollow(db.Model):
    __tablename__ = 'member_follow'

    id = db.Column(db.Integer, primary_key=True)
    follower_id = db.Column(
        db.Integer, db.ForeignKey('member.id', ondelete='CASCADE'),
        nullable=False, index=True,
    )
    following_id = db.Column(
        db.Integer, db.ForeignKey('member.id', ondelete='CASCADE'),
        nullable=False, index=True,
    )
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    follower = db.relationship(
        'Member', foreign_keys=[follower_id],
        backref=db.backref('following_links', lazy='dynamic', cascade='all, delete-orphan'),
    )
    following = db.relationship(
        'Member', foreign_keys=[following_id],
        backref=db.backref('follower_links', lazy='dynamic', cascade='all, delete-orphan'),
    )

    __table_args__ = (
        db.UniqueConstraint('follower_id', 'following_id', name='uq_member_follow'),
    )


class MemberFollowRequest(db.Model):
    __tablename__ = 'member_follow_request'

    id = db.Column(db.Integer, primary_key=True)
    from_member_id = db.Column(
        db.Integer, db.ForeignKey('member.id', ondelete='CASCADE'),
        nullable=False, index=True,
    )
    to_member_id = db.Column(
        db.Integer, db.ForeignKey('member.id', ondelete='CASCADE'),
        nullable=False, index=True,
    )
    status = db.Column(db.String(20), default='pending', nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    updated_at = db.Column(
        db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False,
    )

    sender = db.relationship('Member', foreign_keys=[from_member_id])
    recipient = db.relationship('Member', foreign_keys=[to_member_id])

    __table_args__ = (
        db.Index('ix_member_follow_request_pair', 'from_member_id', 'to_member_id', 'status'),
    )


class MemberBlock(db.Model):
    __tablename__ = 'member_block'

    id = db.Column(db.Integer, primary_key=True)
    blocker_id = db.Column(
        db.Integer, db.ForeignKey('member.id', ondelete='CASCADE'),
        nullable=False, index=True,
    )
    blocked_id = db.Column(
        db.Integer, db.ForeignKey('member.id', ondelete='CASCADE'),
        nullable=False, index=True,
    )
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    blocker = db.relationship('Member', foreign_keys=[blocker_id])
    blocked = db.relationship('Member', foreign_keys=[blocked_id])

    __table_args__ = (
        db.UniqueConstraint('blocker_id', 'blocked_id', name='uq_member_block'),
    )


# ---------------------------------------------------------------------------
# Membership payments, leadership appointments, judging and audit
#
# These tables extend the existing Premium subscription flow. A member
# submission stays a *claim* in ``MembershipPayment`` until an independently
# recorded ``ReceivedTransaction`` is matched to it by the backend.
# ---------------------------------------------------------------------------

LEADERSHIP_POSITIONS = (
    'chairperson',
    'vice_chairperson',
    'secretary',
    'treasurer',
    'project_manager',
    'communication_branding',
    'coordination_officer',
    'event_planner',
)


class LeadershipAppointment(db.Model):
    """A person's current or past position in the club.

    The member account is untouched: ending an appointment revokes the
    position's permissions but keeps the member, their history and their
    judging record.
    """

    __tablename__ = 'leadership_appointment'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False, index=True)
    position = db.Column(db.String(40), nullable=False)
    status = db.Column(db.String(20), nullable=False, default='active', server_default='active')
    appointed_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=True)
    appointed_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    ended_at = db.Column(db.DateTime, nullable=True)
    ended_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=True)
    note = db.Column(db.Text)

    user = db.relationship('User', foreign_keys=[user_id], backref='leadership_appointments')
    appointer = db.relationship('User', foreign_keys=[appointed_by])

    __table_args__ = (
        db.Index('ix_leadership_appointment_user_status', 'user_id', 'status'),
    )

    def __repr__(self):
        return f'<LeadershipAppointment {self.user_id} {self.position} {self.status}>'


class ReceivedTransaction(db.Model):
    """A payment the club independently received on its Lipa Number.

    Recorded by the Treasurer after checking the club's provider records, never
    copied from a member's claim. ``status`` is available, claimed, matched,
    consumed, reversed or disputed.
    """

    __tablename__ = 'received_transaction'

    id = db.Column(db.Integer, primary_key=True)
    provider = db.Column(db.String(40), nullable=False)
    reference = db.Column(db.String(80), nullable=False)
    reference_normalized = db.Column(db.String(80), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    currency = db.Column(db.String(8), nullable=False, default='TZS', server_default='TZS')
    recipient = db.Column(db.String(120))
    paid_at = db.Column(db.DateTime)
    status = db.Column(db.String(20), nullable=False, default='available', server_default='available')
    note = db.Column(db.Text)
    recorded_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    consumed_payment_id = db.Column(
        db.Integer, db.ForeignKey('membership_payment.id'), nullable=True, unique=True
    )
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    recorder = db.relationship('User', foreign_keys=[recorded_by])
    consumed_payment = db.relationship('MembershipPayment', foreign_keys=[consumed_payment_id])

    __table_args__ = (
        db.UniqueConstraint('provider', 'reference_normalized', name='uq_received_transaction_reference'),
        db.Index('ix_received_transaction_status', 'status'),
    )

    def __repr__(self):
        return f'<ReceivedTransaction {self.provider}:{self.reference} {self.status}>'


class PaymentDispute(db.Model):
    """A correction or dispute raised about one payment claim."""

    __tablename__ = 'payment_dispute'

    id = db.Column(db.Integer, primary_key=True)
    payment_id = db.Column(db.Integer, db.ForeignKey('membership_payment.id'), nullable=False, index=True)
    member_id = db.Column(db.Integer, db.ForeignKey('member.id'), nullable=False, index=True)
    kind = db.Column(db.String(30), nullable=False, default='correction')
    message = db.Column(db.Text, nullable=False)
    proposed_reference = db.Column(db.String(80))
    status = db.Column(db.String(30), nullable=False, default='open', server_default='open')
    resolution = db.Column(db.Text)
    resolved_by = db.Column(db.Integer, db.ForeignKey('user.id'))
    resolved_at = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    payment = db.relationship('MembershipPayment', backref='disputes')
    member = db.relationship('Member', backref='payment_disputes')
    resolver = db.relationship('User', foreign_keys=[resolved_by])


class JudgeInvitation(db.Model):
    """A scoped invitation to judge one competition.

    Accepting creates or reactivates the matching ``CompetitionJudge`` row; the
    judge gains no other administration rights.
    """

    __tablename__ = 'judge_invitation'

    id = db.Column(db.Integer, primary_key=True)
    competition_id = db.Column(db.Integer, db.ForeignKey('competition.id'), nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False, index=True)
    invited_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    status = db.Column(db.String(20), nullable=False, default='invited', server_default='invited')
    message = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    responded_at = db.Column(db.DateTime)
    revoked_at = db.Column(db.DateTime)

    competition = db.relationship('Competition', backref='judge_invitations')
    user = db.relationship('User', foreign_keys=[user_id], backref='judge_invitations')
    inviter = db.relationship('User', foreign_keys=[invited_by])

    __table_args__ = (
        db.UniqueConstraint('competition_id', 'user_id', name='uq_judge_invitation_competition_user'),
    )


class AuditEvent(db.Model):
    """Append-only record of a sensitive financial or administrative action."""

    __tablename__ = 'audit_event'

    id = db.Column(db.Integer, primary_key=True)
    actor_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=True, index=True)
    actor_position = db.Column(db.String(40))
    action = db.Column(db.String(80), nullable=False)
    entity_type = db.Column(db.String(40), nullable=False)
    entity_id = db.Column(db.Integer)
    before_json = db.Column(db.Text)
    after_json = db.Column(db.Text)
    reason = db.Column(db.Text)
    request_id = db.Column(db.String(80))
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False, index=True)

    actor = db.relationship('User', foreign_keys=[actor_id])

    def __repr__(self):
        return f'<AuditEvent {self.action} {self.entity_type}:{self.entity_id}>'
