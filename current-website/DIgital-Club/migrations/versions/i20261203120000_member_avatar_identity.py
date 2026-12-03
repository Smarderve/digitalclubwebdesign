"""Member gender and selectable avatar identity.

Revision ID: i20261203120000
Revises: h20261202190000
"""

from alembic import op
import sqlalchemy as sa


revision = 'i20261203120000'
down_revision = 'h20261202190000'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('member', schema=None) as batch_op:
        batch_op.add_column(sa.Column('gender', sa.String(length=20), nullable=True))
        batch_op.add_column(sa.Column('avatar_icon', sa.String(length=40), nullable=True))
        batch_op.add_column(sa.Column('avatar_theme', sa.String(length=40), nullable=True))


def downgrade():
    with op.batch_alter_table('member', schema=None) as batch_op:
        batch_op.drop_column('avatar_theme')
        batch_op.drop_column('avatar_icon')
        batch_op.drop_column('gender')
