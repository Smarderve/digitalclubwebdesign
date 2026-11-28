"""member profile privacy

Revision ID: d20261127120000
Revises: c20260703100000
Create Date: 2026-11-27 12:00:00.000000

Additive only: three nullable-with-default columns on ``member``. New rows are
private, and existing approved members are backfilled to public because every
one of them was publicly listed before this revision — deploying privacy must
not silently empty the member directory.

Scope: the member profile surface (own profile, MD50 directory, PU17/PU18
public member endpoints). Leaderboards and ID verification are untouched.
"""
from alembic import op
import sqlalchemy as sa


revision = 'd20261127120000'
down_revision = 'c20260703100000'
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    columns = {column['name'] for column in inspector.get_columns('member')}

    first_run = 'profile_visibility' not in columns

    if first_run:
        op.add_column(
            'member',
            sa.Column(
                'profile_visibility',
                sa.String(length=10),
                nullable=False,
                server_default='private',
            ),
        )
    if 'discoverable' not in columns:
        op.add_column(
            'member',
            sa.Column(
                'discoverable',
                sa.Boolean(),
                nullable=False,
                server_default=sa.text('0'),
            ),
        )
    if 'privacy_sections' not in columns:
        op.add_column('member', sa.Column('privacy_sections', sa.Text()))

    # Runs after every column exists. Existing approved members were all listed
    # publicly before this revision, so they opt in; anyone created later gets
    # the private defaults instead.
    if first_run:
        op.execute(
            "UPDATE member SET profile_visibility = 'public', discoverable = 1 "
            'WHERE user_id IN (SELECT id FROM "user" WHERE is_approved = 1)'
        )


def downgrade():
    with op.batch_alter_table('member') as batch:
        batch.drop_column('privacy_sections')
        batch.drop_column('discoverable')
        batch.drop_column('profile_visibility')
