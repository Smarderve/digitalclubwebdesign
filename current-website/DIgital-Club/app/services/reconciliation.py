"""Membership payment claims and independent transaction reconciliation.

Rules enforced here, not in the browser:

* A member submission is a claim. It never marks a payment received.
* Only a ``ReceivedTransaction`` recorded by an authorised Treasurer can fund a
  subscription, and it can fund exactly one.
* Matching is atomic: the transaction is consumed and the payment verified in
  one database transaction, guarded by a conditional update plus the unique
  constraint on ``MembershipPayment.received_transaction_id``.
* Amount, currency, provider and reference must agree, and the amount must be
  the configured Premium price.
* Repeating a match is idempotent and never activates a second semester.
"""

from datetime import datetime, timezone

from sqlalchemy.exc import IntegrityError

from app import db
from app.leadership import record_audit
from app.models import MemberNotification, MembershipPayment, NotificationBatch, ReceivedTransaction
from app.services.subscriptions import (
    current_semester,
    premium_price,
    provider_ids,
    provider_label,
)
from app.time_utils import app_now_naive

CLAIM_TYPES = ('transaction_id', 'screenshot', 'receipt')
TXN_AVAILABLE = ('available', 'claimed')


class PaymentError(Exception):
    """A user-facing reconciliation failure with an HTTP status and code."""

    def __init__(self, message, status=400, code='PAYMENT_ERROR'):
        super().__init__(message)
        self.message = message
        self.status = status
        self.code = code


def normalize_reference(value):
    """Upper-case and collapse whitespace; digits and letters stay intact."""
    return ''.join(str(value or '').split()).upper()


def claim_status(payment):
    """The status a member sees, derived from the stored row."""
    if payment.status == 'verified':
        return 'approved'
    if payment.status == 'rejected':
        return 'rejected'
    if payment.claim_type == 'transaction_id' and payment.received_transaction_id is None:
        return 'awaiting_reconciliation'
    if payment.claim_type in ('screenshot', 'receipt'):
        return 'awaiting_manual_review'
    return 'pending'


# ---------------------------------------------------------------------------
# Received transactions
# ---------------------------------------------------------------------------

def record_received_transaction(actor, data):
    """Record a payment the club independently received.

    ``data`` carries provider, reference, amount, currency, recipient, paid_at
    and note. The row is committed before matching so a failure to match never
    discards a genuine received payment.
    """
    provider = str(data.get('provider') or '').strip().lower()
    reference = str(data.get('reference') or '').strip()
    if provider not in provider_ids():
        raise PaymentError('Choose a payment channel that the club has enabled.')
    if len(reference) < 4:
        raise PaymentError('Enter the full transaction reference.')
    try:
        amount = float(data.get('amount'))
    except (TypeError, ValueError):
        raise PaymentError('Enter the amount received.')
    if amount <= 0:
        raise PaymentError('Enter the amount received.')
    currency = str(data.get('currency') or 'TZS').strip().upper()
    if currency != 'TZS':
        raise PaymentError('Only TZS payments are accepted for this plan.')

    paid_at = data.get('paid_at')
    if isinstance(paid_at, str):
        paid_at = paid_at.strip()
        if paid_at:
            try:
                paid_at = datetime.fromisoformat(paid_at.replace('Z', '+00:00'))
            except ValueError:
                raise PaymentError('Enter a valid date and time received.')
            if paid_at.tzinfo is not None:
                paid_at = paid_at.astimezone(timezone.utc).replace(tzinfo=None)
        else:
            paid_at = None
    elif paid_at is not None and not isinstance(paid_at, datetime):
        raise PaymentError('Enter a valid date and time received.')
    if paid_at is None:
        paid_at = app_now_naive()

    normalized = normalize_reference(reference)
    existing = ReceivedTransaction.query.filter_by(
        provider=provider, reference_normalized=normalized
    ).first()
    if existing is not None:
        raise PaymentError(
            'That transaction is already recorded for this provider.',
            status=409,
            code='TRANSACTION_EXISTS',
        )

    transaction = ReceivedTransaction(
        provider=provider,
        reference=reference,
        reference_normalized=normalized,
        amount=amount,
        currency=currency,
        recipient=str(data.get('recipient') or '').strip() or None,
        paid_at=paid_at,
        status='available',
        note=str(data.get('note') or '').strip() or None,
        recorded_by=actor.id,
    )
    db.session.add(transaction)
    try:
        db.session.flush()
    except IntegrityError:
        db.session.rollback()
        raise PaymentError(
            'That transaction is already recorded for this provider.',
            status=409,
            code='TRANSACTION_EXISTS',
        )

    record_audit(
        'finance.transaction.record', 'received_transaction', transaction.id,
        actor=actor,
        after=f'{provider}:{reference} amount={amount} {currency}',
    )
    db.session.commit()

    payment, matched = reconcile_transaction(transaction.id, actor)
    return transaction, matched


def reconcile_transaction(transaction_id, actor):
    """Match one available transaction to the single pending claim that fits.

    Returns ``(payment, matched)``. Raises ``PaymentError`` when more than one
    claim shares the reference, which needs manual investigation.
    """
    transaction = ReceivedTransaction.query.get(transaction_id)
    if transaction is None:
        raise PaymentError('That transaction does not exist.', status=404, code='NOT_FOUND')
    if transaction.status not in TXN_AVAILABLE:
        return transaction.consumed_payment, False

    claims = (
        MembershipPayment.query
        .filter_by(status='pending', provider=transaction.provider)
        .filter(MembershipPayment.received_transaction_id.is_(None))
        .all()
    )
    matches = [
        claim for claim in claims
        if normalize_reference(claim.reference) == transaction.reference_normalized
    ]
    if not matches:
        if transaction.status == 'claimed':
            # The only claim was resolved elsewhere; the money is still here.
            transaction.status = 'available'
            db.session.commit()
        return None, False
    if len(matches) > 1:
        transaction.status = 'disputed'
        for claim in matches:
            claim.notes = (claim.notes or '') + '\nConflicting claims for the same reference.'
        record_audit(
            'finance.transaction.conflict', 'received_transaction', transaction.id,
            actor=actor, reason='More than one pending claim used this reference.',
        )
        db.session.commit()
        raise PaymentError(
            'More than one member claim uses this reference. It needs manual review.',
            status=409,
            code='TRANSACTION_CONFLICT',
        )

    claim = matches[0]
    return approve_claim(actor, claim, transaction=transaction)


def approve_claim(actor, payment, transaction=None):
    """Consume a transaction and activate the semester it pays for.

    Idempotent: an already-verified claim is returned untouched.
    """
    if payment.status == 'verified':
        return payment, False
    if payment.status != 'pending':
        raise PaymentError(
            'This claim is no longer waiting for review.',
            status=409,
            code='CLAIM_NOT_PENDING',
        )

    if transaction is None:
        transaction = ReceivedTransaction.query.filter_by(
            provider=payment.provider,
            reference_normalized=normalize_reference(payment.reference),
        ).first()
        if transaction is None:
            raise PaymentError(
                'Record the payment received by the club before approving this claim.',
                status=400,
                code='TRANSACTION_REQUIRED',
            )

    if transaction.provider != payment.provider:
        raise PaymentError('The transaction provider does not match the claim.')
    if transaction.status not in TXN_AVAILABLE:
        raise PaymentError(
            'That transaction has already been used or is under review.',
            status=409,
            code='TRANSACTION_UNAVAILABLE',
        )
    if round(float(transaction.amount), 2) != round(float(premium_price()), 2):
        raise PaymentError(
            'The amount received does not match the Premium price.',
            status=422,
            code='AMOUNT_MISMATCH',
        )
    if transaction.currency != 'TZS':
        raise PaymentError('The transaction is not in TZS.', status=422, code='CURRENCY_MISMATCH')

    consumed = (
        ReceivedTransaction.query
        .filter(
            ReceivedTransaction.id == transaction.id,
            ReceivedTransaction.status.in_(TXN_AVAILABLE),
        )
        .update(
            {
                'status': 'consumed',
                'consumed_payment_id': payment.id,
                'updated_at': app_now_naive(),
            },
            synchronize_session=False,
        )
    )
    if consumed != 1:
        db.session.rollback()
        raise PaymentError(
            'That transaction has already been used.',
            status=409,
            code='TRANSACTION_UNAVAILABLE',
        )

    payment.status = 'verified'
    payment.verified_by = actor.id
    payment.verified_at = app_now_naive()
    payment.matched_at = app_now_naive()
    payment.received_transaction_id = transaction.id
    payment.rejection_reason = None

    _notify_verified(payment, actor, transaction)
    record_audit(
        'finance.payment.approve', 'membership_payment', payment.id,
        actor=actor,
        after=f'verified by transaction {transaction.provider}:{transaction.reference}',
    )
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        raise PaymentError(
            'That transaction has already funded another subscription.',
            status=409,
            code='TRANSACTION_UNAVAILABLE',
        )
    return payment, True


def _notify_verified(payment, actor, transaction):
    """Tell the member their payment matched and Premium is active.

    The notification is in-app only: this project has no SMS gateway wired to
    payment verification, and pretending to send one would be misleading.
    """
    member = payment.member
    if member is None:
        return
    title = 'Premium subscription activated'
    message = (
        f'Your payment of {int(round(float(transaction.amount)))} TZS '
        f'(reference {transaction.reference}) was verified against the '
        "transaction the club received. Digital Club Premium is now active."
    )
    batch = NotificationBatch(
        sender_user_id=actor.id,
        title=title,
        message=message,
        audience_type='individual',
        recipient_count=1,
    )
    db.session.add(batch)
    db.session.flush()
    db.session.add(
        MemberNotification(batch_id=batch.id, member_id=member.id, title=title, message=message)
    )


def submit_claim(member, actor, provider, reference, claim_type, evidence_path=None):
    """Create a member claim and try to match it immediately.

    Duplicate references are rejected without revealing who else used them.
    """
    if claim_type not in CLAIM_TYPES:
        raise PaymentError('Choose how you want to submit your payment.')
    provider = str(provider or '').strip().lower()
    if provider not in provider_ids():
        raise PaymentError('Choose a payment channel that the club has enabled.')
    reference = str(reference or '').strip()
    if len(reference) < 4:
        raise PaymentError('Enter the transaction reference from your payment.')

    normalized = normalize_reference(reference)
    payment = MembershipPayment(
        member_id=member.id,
        amount=premium_price(),
        payment_date=app_now_naive().date(),
        start_date=datetime.strptime(current_semester()['start'], '%Y-%m-%d').date(),
        end_date=datetime.strptime(current_semester()['end'], '%Y-%m-%d').date(),
        payment_method='mobile_money',
        notes=f'Member submission ({claim_type}).',
        recorded_by=actor.id,
        status='pending',
        plan='premium',
        semester=current_semester()['label'],
        reference=reference,
        provider=provider,
        claim_type=claim_type,
        evidence_path=evidence_path,
        source='member',
    )

    # A reference already claimed by another member is always a conflict, even
    # when no received payment has been recorded yet.
    other_claims = MembershipPayment.query.filter(
        MembershipPayment.status == 'pending',
        MembershipPayment.provider == provider,
        MembershipPayment.member_id != member.id,
    ).all()
    if any(normalize_reference(row.reference) == normalized for row in other_claims):
        raise PaymentError(
            'This transaction ID has already been submitted.',
            status=409,
            code='REFERENCE_CLAIMED',
        )

    transaction = ReceivedTransaction.query.filter_by(
        provider=provider, reference_normalized=normalized
    ).first()
    if transaction is not None:
        if transaction.status == 'consumed':
            raise PaymentError(
                'This transaction ID has already been used.',
                status=409,
                code='TRANSACTION_USED',
            )
        if transaction.status not in TXN_AVAILABLE:
            raise PaymentError(
                'This transaction is under review. Please contact the Treasurer.',
                status=409,
                code='TRANSACTION_DISPUTED',
            )

    db.session.add(payment)
    db.session.flush()
    record_audit(
        'finance.payment.submit', 'membership_payment', payment.id,
        actor=actor, after=f'{provider}:{reference} {claim_type}',
    )
    db.session.commit()

    if transaction is not None:
        try:
            payment, _ = approve_claim(actor, payment, transaction=transaction)
        except PaymentError:
            # The claim is safely stored; the Treasurer resolves the mismatch.
            return payment, False
        return payment, True
    return payment, False


def reject_claim(actor, payment, reason):
    if not str(reason or '').strip():
        raise PaymentError('A reason is required when rejecting a claim.')
    if payment.status != 'pending':
        raise PaymentError('This claim is no longer pending.', status=409, code='CLAIM_NOT_PENDING')
    payment.status = 'rejected'
    payment.verified_by = actor.id
    payment.verified_at = app_now_naive()
    payment.rejection_reason = str(reason).strip()
    record_audit(
        'finance.payment.reject', 'membership_payment', payment.id,
        actor=actor, reason=payment.rejection_reason,
    )
    db.session.commit()
    return payment


def reverse_transaction(actor, transaction, reason):
    if not str(reason or '').strip():
        raise PaymentError('A reason is required when reversing a transaction.')
    if transaction.status not in ('consumed', 'available', 'claimed'):
        raise PaymentError('This transaction cannot be reversed.', status=409)
    before = transaction.status
    transaction.status = 'reversed'
    record_audit(
        'finance.transaction.reverse', 'received_transaction', transaction.id,
        actor=actor, before=before, after='reversed', reason=str(reason).strip(),
    )
    db.session.commit()
    return transaction


def transaction_status_label(status):
    return {
        'available': 'Available',
        'claimed': 'Claimed',
        'matched': 'Matched',
        'consumed': 'Consumed',
        'reversed': 'Reversed',
        'disputed': 'Disputed',
    }.get(status, status)


def provider_name(provider_id):
    return provider_label(provider_id)
