"""Retire the legacy quizmaster account type.

Accounts that still carry ``role = 'quizmaster'`` from the earlier prototype are
ordinary members: the role never granted administrative permissions and the
quizmaster surface has been removed. They are converted to ``student`` so the
application only knows two account levels, ``student`` and ``admin``, with the
administrative role held on ``leadership_appointment``.

Revision ID: j20261203140000
Revises: i20261203120000
"""

from alembic import op
import sqlalchemy as sa


revision = 'j20261203140000'
down_revision = 'i20261203120000'
branch_labels = None
depends_on = None


def upgrade():
    op.execute(
        sa.text("UPDATE user SET role = 'student' WHERE role = 'quizmaster'")
    )


def downgrade():
    # The quizmaster role is intentionally not restored: there is no supported
    # way to grant it, so no data is lost by leaving these accounts as members.
    pass
