"""Received transactions, leadership appointments, judging and audit.

Additive only: existing membership payments keep their rows and status. The new
tables back the Treasurer's independent transaction register, the club's
leadership positions and scoped judge invitations.

Revision ID: g20261202120000
Revises: f20261130120000
"""

from alembic import op
import sqlalchemy as sa

revision = 'g20261202120000'
down_revision = 'f20261130120000'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'leadership_appointment',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('position', sa.String(length=40), nullable=False),
        sa.Column('status', sa.String(length=20), nullable=False, server_default='active'),
        sa.Column('appointed_by', sa.Integer(), nullable=True),
        sa.Column('appointed_at', sa.DateTime(), nullable=False),
        sa.Column('ended_at', sa.DateTime(), nullable=True),
        sa.Column('ended_by', sa.Integer(), nullable=True),
        sa.Column('note', sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['user.id']),
        sa.ForeignKeyConstraint(['appointed_by'], ['user.id']),
        sa.ForeignKeyConstraint(['ended_by'], ['user.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(
        'ix_leadership_appointment_user_status',
        'leadership_appointment', ['user_id', 'status'],
    )

    op.create_table(
        'received_transaction',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('provider', sa.String(length=40), nullable=False),
        sa.Column('reference', sa.String(length=80), nullable=False),
        sa.Column('reference_normalized', sa.String(length=80), nullable=False),
        sa.Column('amount', sa.Float(), nullable=False),
        sa.Column('currency', sa.String(length=8), nullable=False, server_default='TZS'),
        sa.Column('recipient', sa.String(length=120), nullable=True),
        sa.Column('paid_at', sa.DateTime(), nullable=True),
        sa.Column('status', sa.String(length=20), nullable=False, server_default='available'),
        sa.Column('note', sa.Text(), nullable=True),
        sa.Column('recorded_by', sa.Integer(), nullable=False),
        sa.Column('consumed_payment_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['recorded_by'], ['user.id']),
        sa.ForeignKeyConstraint(['consumed_payment_id'], ['membership_payment.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('consumed_payment_id', name='uq_received_transaction_payment'),
        sa.UniqueConstraint(
            'provider', 'reference_normalized',
            name='uq_received_transaction_reference',
        ),
    )
    op.create_index('ix_received_transaction_status', 'received_transaction', ['status'])

    op.add_column('membership_payment', sa.Column('provider', sa.String(length=40), nullable=True))
    op.add_column('membership_payment', sa.Column('claim_type', sa.String(length=20), nullable=True))
    op.add_column('membership_payment', sa.Column('evidence_path', sa.String(length=255), nullable=True))
    op.add_column('membership_payment', sa.Column('received_transaction_id', sa.Integer(), nullable=True))
    op.add_column('membership_payment', sa.Column('matched_at', sa.DateTime(), nullable=True))
    with op.batch_alter_table('membership_payment') as batch:
        batch.create_foreign_key(
            'fk_membership_payment_received_transaction',
            'received_transaction',
            ['received_transaction_id'],
            ['id'],
        )
        batch.create_unique_constraint(
            'uq_membership_payment_received_transaction',
            ['received_transaction_id'],
        )

    op.create_table(
        'payment_dispute',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('payment_id', sa.Integer(), nullable=False),
        sa.Column('member_id', sa.Integer(), nullable=False),
        sa.Column('kind', sa.String(length=30), nullable=False, server_default='correction'),
        sa.Column('message', sa.Text(), nullable=False),
        sa.Column('proposed_reference', sa.String(length=80), nullable=True),
        sa.Column('status', sa.String(length=30), nullable=False, server_default='open'),
        sa.Column('resolution', sa.Text(), nullable=True),
        sa.Column('resolved_by', sa.Integer(), nullable=True),
        sa.Column('resolved_at', sa.DateTime(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['payment_id'], ['membership_payment.id']),
        sa.ForeignKeyConstraint(['member_id'], ['member.id']),
        sa.ForeignKeyConstraint(['resolved_by'], ['user.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_payment_dispute_payment', 'payment_dispute', ['payment_id'])
    op.create_index('ix_payment_dispute_member', 'payment_dispute', ['member_id'])

    op.create_table(
        'judge_invitation',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('competition_id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('invited_by', sa.Integer(), nullable=False),
        sa.Column('status', sa.String(length=20), nullable=False, server_default='invited'),
        sa.Column('message', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('responded_at', sa.DateTime(), nullable=True),
        sa.Column('revoked_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['competition_id'], ['competition.id']),
        sa.ForeignKeyConstraint(['user_id'], ['user.id']),
        sa.ForeignKeyConstraint(['invited_by'], ['user.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint(
            'competition_id', 'user_id', name='uq_judge_invitation_competition_user',
        ),
    )
    op.create_index('ix_judge_invitation_competition', 'judge_invitation', ['competition_id'])
    op.create_index('ix_judge_invitation_user', 'judge_invitation', ['user_id'])

    op.create_table(
        'audit_event',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('actor_id', sa.Integer(), nullable=True),
        sa.Column('actor_position', sa.String(length=40), nullable=True),
        sa.Column('action', sa.String(length=80), nullable=False),
        sa.Column('entity_type', sa.String(length=40), nullable=False),
        sa.Column('entity_id', sa.Integer(), nullable=True),
        sa.Column('before_json', sa.Text(), nullable=True),
        sa.Column('after_json', sa.Text(), nullable=True),
        sa.Column('reason', sa.Text(), nullable=True),
        sa.Column('request_id', sa.String(length=80), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['actor_id'], ['user.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_audit_event_actor', 'audit_event', ['actor_id'])
    op.create_index('ix_audit_event_created', 'audit_event', ['created_at'])


def downgrade():
    op.drop_index('ix_audit_event_created', table_name='audit_event')
    op.drop_index('ix_audit_event_actor', table_name='audit_event')
    op.drop_table('audit_event')
    op.drop_index('ix_judge_invitation_user', table_name='judge_invitation')
    op.drop_index('ix_judge_invitation_competition', table_name='judge_invitation')
    op.drop_table('judge_invitation')
    op.drop_index('ix_payment_dispute_member', table_name='payment_dispute')
    op.drop_index('ix_payment_dispute_payment', table_name='payment_dispute')
    op.drop_table('payment_dispute')
    with op.batch_alter_table('membership_payment') as batch:
        batch.drop_constraint('uq_membership_payment_received_transaction', type_='unique')
        batch.drop_constraint('fk_membership_payment_received_transaction', type_='foreignkey')
    op.drop_column('membership_payment', 'matched_at')
    op.drop_column('membership_payment', 'received_transaction_id')
    op.drop_column('membership_payment', 'evidence_path')
    op.drop_column('membership_payment', 'claim_type')
    op.drop_column('membership_payment', 'provider')
    op.drop_index('ix_received_transaction_status', table_name='received_transaction')
    op.drop_table('received_transaction')
    op.drop_index('ix_leadership_appointment_user_status', table_name='leadership_appointment')
    op.drop_table('leadership_appointment')
