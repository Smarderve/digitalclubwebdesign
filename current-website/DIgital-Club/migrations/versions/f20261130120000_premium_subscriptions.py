"""Membership subscription lifecycle for Digital Club Premium.

Additive only: existing admin-recorded payments are backfilled as verified, so
current members keep their entitlement. Member submissions start pending and
only grant Premium once an administrator verifies them.

Revision ID: f20261130120000
Revises: e20261127130000
"""

from alembic import op
import sqlalchemy as sa

revision = 'f20261130120000'
down_revision = 'e20261127130000'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        'membership_payment',
        sa.Column('status', sa.String(length=20), nullable=False, server_default='verified'),
    )
    op.add_column(
        'membership_payment',
        sa.Column('plan', sa.String(length=20), nullable=False, server_default='premium'),
    )
    op.add_column('membership_payment', sa.Column('semester', sa.String(length=80), nullable=True))
    op.add_column('membership_payment', sa.Column('reference', sa.String(length=80), nullable=True))
    op.add_column('membership_payment', sa.Column('proof_path', sa.String(length=255), nullable=True))
    op.add_column(
        'membership_payment',
        sa.Column('source', sa.String(length=20), nullable=False, server_default='admin'),
    )
    op.add_column('membership_payment', sa.Column('verified_by', sa.Integer(), nullable=True))
    op.add_column('membership_payment', sa.Column('verified_at', sa.DateTime(), nullable=True))
    op.add_column('membership_payment', sa.Column('rejection_reason', sa.Text(), nullable=True))
    with op.batch_alter_table('membership_payment') as batch:
        batch.create_foreign_key(
            'fk_membership_payment_verified_by_user',
            'user',
            ['verified_by'],
            ['id'],
        )
    op.create_index(
        'ix_membership_payment_status_source',
        'membership_payment',
        ['status', 'source'],
    )


def downgrade():
    op.drop_index('ix_membership_payment_status_source', table_name='membership_payment')
    with op.batch_alter_table('membership_payment') as batch:
        batch.drop_constraint('fk_membership_payment_verified_by_user', type_='foreignkey')
    op.drop_column('membership_payment', 'rejection_reason')
    op.drop_column('membership_payment', 'verified_at')
    op.drop_column('membership_payment', 'verified_by')
    op.drop_column('membership_payment', 'source')
    op.drop_column('membership_payment', 'proof_path')
    op.drop_column('membership_payment', 'reference')
    op.drop_column('membership_payment', 'semester')
    op.drop_column('membership_payment', 'plan')
    op.drop_column('membership_payment', 'status')
