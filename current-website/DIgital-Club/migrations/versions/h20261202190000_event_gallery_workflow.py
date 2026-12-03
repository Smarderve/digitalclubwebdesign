"""Event lifecycle fields and the post-event gallery workflow.

Revision ID: h20261202190000
Revises: g20261202120000
"""

from alembic import op
import sqlalchemy as sa


revision = 'h20261202190000'
down_revision = 'g20261202120000'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('event', schema=None) as batch_op:
        batch_op.add_column(sa.Column('ends_at', sa.DateTime(), nullable=True))
        batch_op.add_column(sa.Column('status', sa.String(length=20), nullable=False, server_default='scheduled'))
        batch_op.add_column(sa.Column('cancelled_reason', sa.Text(), nullable=True))
        batch_op.add_column(sa.Column('organizer_id', sa.Integer(), nullable=True))
        batch_op.create_foreign_key('fk_event_organizer_member', 'member', ['organizer_id'], ['id'])

    op.create_table(
        'event_gallery',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('event_id', sa.Integer(), nullable=False),
        sa.Column('status', sa.String(length=30), nullable=False, server_default='awaiting_submission'),
        sa.Column('submitted_by', sa.Integer(), nullable=True),
        sa.Column('submitted_at', sa.DateTime(), nullable=True),
        sa.Column('reviewed_by', sa.Integer(), nullable=True),
        sa.Column('reviewed_at', sa.DateTime(), nullable=True),
        sa.Column('review_note', sa.Text(), nullable=True),
        sa.Column('no_photos_reason', sa.Text(), nullable=True),
        sa.Column('no_photos_by', sa.Integer(), nullable=True),
        sa.Column('no_photos_at', sa.DateTime(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['event_id'], ['event.id'], name='fk_event_gallery_event'),
        sa.ForeignKeyConstraint(['submitted_by'], ['user.id'], name='fk_event_gallery_submitter'),
        sa.ForeignKeyConstraint(['reviewed_by'], ['user.id'], name='fk_event_gallery_reviewer'),
        sa.ForeignKeyConstraint(['no_photos_by'], ['user.id'], name='fk_event_gallery_no_photos_by'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('event_id', name='uq_event_gallery_event'),
    )
    op.create_index('ix_event_gallery_event_id', 'event_gallery', ['event_id'], unique=False)

    op.create_table(
        'event_photo',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('gallery_id', sa.Integer(), nullable=False),
        sa.Column('filename', sa.String(length=160), nullable=False),
        sa.Column('original_name', sa.String(length=200), nullable=True),
        sa.Column('caption', sa.String(length=200), nullable=True),
        sa.Column('alt_text', sa.String(length=200), nullable=True),
        sa.Column('position', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_by', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['gallery_id'], ['event_gallery.id'], name='fk_event_photo_gallery'),
        sa.ForeignKeyConstraint(['created_by'], ['user.id'], name='fk_event_photo_creator'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_event_photo_gallery_id', 'event_photo', ['gallery_id'], unique=False)


def downgrade():
    op.drop_index('ix_event_photo_gallery_id', table_name='event_photo')
    op.drop_table('event_photo')
    op.drop_index('ix_event_gallery_event_id', table_name='event_gallery')
    op.drop_table('event_gallery')
    with op.batch_alter_table('event', schema=None) as batch_op:
        batch_op.drop_constraint('fk_event_organizer_member', type_='foreignkey')
        batch_op.drop_column('organizer_id')
        batch_op.drop_column('cancelled_reason')
        batch_op.drop_column('status')
        batch_op.drop_column('ends_at')
