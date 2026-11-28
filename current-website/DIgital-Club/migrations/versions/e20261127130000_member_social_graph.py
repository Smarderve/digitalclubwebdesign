"""member social graph

Revision ID: e20261127130000
Revises: d20261127120000
Create Date: 2026-11-27 13:00:00.000000

Additive only: three new tables (follows, follow requests, blocks). No existing
column or row is touched, so the migration is safe on a populated database and
its downgrade drops exactly the three tables it created.
"""
from alembic import op
import sqlalchemy as sa


revision = 'e20261127130000'
down_revision = 'd20261127120000'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'member_follow',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('follower_id', sa.Integer(), nullable=False),
        sa.Column('following_id', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['follower_id'], ['member.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['following_id'], ['member.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('follower_id', 'following_id', name='uq_member_follow'),
    )
    op.create_index('ix_member_follow_follower_id', 'member_follow', ['follower_id'])
    op.create_index('ix_member_follow_following_id', 'member_follow', ['following_id'])

    op.create_table(
        'member_follow_request',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('from_member_id', sa.Integer(), nullable=False),
        sa.Column('to_member_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.String(length=20), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['from_member_id'], ['member.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['to_member_id'], ['member.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(
        'ix_member_follow_request_from_member_id', 'member_follow_request', ['from_member_id']
    )
    op.create_index(
        'ix_member_follow_request_to_member_id', 'member_follow_request', ['to_member_id']
    )
    op.create_index(
        'ix_member_follow_request_pair',
        'member_follow_request',
        ['from_member_id', 'to_member_id', 'status'],
    )

    op.create_table(
        'member_block',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('blocker_id', sa.Integer(), nullable=False),
        sa.Column('blocked_id', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['blocker_id'], ['member.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['blocked_id'], ['member.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('blocker_id', 'blocked_id', name='uq_member_block'),
    )
    op.create_index('ix_member_block_blocker_id', 'member_block', ['blocker_id'])
    op.create_index('ix_member_block_blocked_id', 'member_block', ['blocked_id'])


def downgrade():
    op.drop_index('ix_member_block_blocked_id', table_name='member_block')
    op.drop_index('ix_member_block_blocker_id', table_name='member_block')
    op.drop_table('member_block')

    op.drop_index('ix_member_follow_request_pair', table_name='member_follow_request')
    op.drop_index(
        'ix_member_follow_request_to_member_id', table_name='member_follow_request'
    )
    op.drop_index(
        'ix_member_follow_request_from_member_id', table_name='member_follow_request'
    )
    op.drop_table('member_follow_request')

    op.drop_index('ix_member_follow_following_id', table_name='member_follow')
    op.drop_index('ix_member_follow_follower_id', table_name='member_follow')
    op.drop_table('member_follow')
