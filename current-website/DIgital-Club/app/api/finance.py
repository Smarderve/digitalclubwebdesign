"""Finance & Membership API for authorised leadership.

Every route resolves a granular permission, not a role string. Financial reads
are limited to finance permissions; the Treasurer cannot reach course or
competition administration through this module, and the finance module is not
reachable at all without ``finance.view``.
"""

import os

from flask import current_app, request, send_file
from flask_login import current_user
from sqlalchemy import func, or_

from app import db
from app.api import api_bp
from app.api.errors import ApiError, json_endpoint
from app.api.responses import no_store, success
from app.api.validation import (
    get_int,
    get_optional_json,
    get_pagination,
    get_string,
    require_json,
)
from app.leadership import api_permission_required
from app.models import Member, MembershipPayment, ReceivedTransaction, User
from app.services.reconciliation import (
    PaymentError,
    approve_claim,
    claim_status,
    provider_name,
    reconcile_transaction,
    record_received_transaction,
    reject_claim,
    reverse_transaction,
)
from app.services.subscriptions import (
    current_semester,
    enabled_providers,
    premium_price,
)
from app.api.serializers import iso

FINANCE_READ = api_permission_required('finance.view')
TRANSACTIONS_READ = api_permission_required('finance.transactions.view')
TRANSACTIONS_CREATE = api_permission_required('finance.transactions.create')
PAYMENTS_REVIEW = api_permission_required('finance.payments.review')


def _payment_error(error):
    raise ApiError(error.message, status=error.status, code=error.code)


def _member_row(member):
    if member is None:
        return None
    return {
        'id': member.id,
        'name': member.full_name,
        'member_number': member.member_id_number,
        'course': member.course,
        'email': member.user.email if member.user else None,
    }


def _claim_payload(payment, *, include_evidence=True):
    return {
        'id': payment.id,
        'member': _member_row(payment.member),
        'method': payment.claim_type or payment.payment_method,
        'provider': payment.provider,
        'provider_label': provider_name(payment.provider) if payment.provider else None,
        'reference': payment.reference,
        'amount': payment.amount,
        'status': claim_status(payment),
        'stored_status': payment.status,
        'semester': payment.semester,
        'period': {'start': iso(payment.start_date), 'end': iso(payment.end_date)},
        'submitted_at': iso(payment.created_at),
        'verified_at': iso(payment.verified_at),
        'rejection_reason': payment.rejection_reason,
        'evidence_available': bool(payment.evidence_path),
        'transaction_id': payment.received_transaction_id,
    }


def _transaction_payload(transaction):
    return {
        'id': transaction.id,
        'provider': transaction.provider,
        'provider_label': provider_name(transaction.provider),
        'reference': transaction.reference,
        'amount': transaction.amount,
        'currency': transaction.currency,
        'recipient': transaction.recipient,
        'paid_at': iso(transaction.paid_at),
        'status': transaction.status,
        'note': transaction.note,
        'recorded_by': transaction.recorder.email if transaction.recorder else None,
        'recorded_at': iso(transaction.created_at),
        'consumed_payment_id': transaction.consumed_payment_id,
        'member': _member_row(transaction.consumed_payment.member)
        if transaction.consumed_payment else None,
    }


@api_bp.route('/admin/finance/overview', methods=['GET'])
@json_endpoint
@FINANCE_READ
def finance_overview():
    """Counts derived from stored rows only; pending claims are not revenue."""
    received_total = (
        db.session.query(func.coalesce(func.sum(ReceivedTransaction.amount), 0))
        .filter(ReceivedTransaction.status == 'consumed')
        .scalar()
    )
    recent_transactions = (
        ReceivedTransaction.query.order_by(ReceivedTransaction.created_at.desc())
        .limit(5).all()
    )
    recent_payments = (
        MembershipPayment.query.order_by(MembershipPayment.created_at.desc())
        .limit(5).all()
    )
    data = {
        'plan': {'name': 'Digital Club Premium', 'price': premium_price(), 'currency': 'TZS'},
        'semester': current_semester(),
        'providers': enabled_providers(),
        'totals': {
            'consumed_amount': float(received_total or 0),
            'consumed_transactions': ReceivedTransaction.query.filter_by(status='consumed').count(),
            'available_transactions': ReceivedTransaction.query.filter_by(status='available').count(),
            'disputed_transactions': ReceivedTransaction.query.filter_by(status='disputed').count(),
            'pending_claims': MembershipPayment.query.filter_by(status='pending').count(),
            'approved_claims': MembershipPayment.query.filter_by(status='verified').count(),
            'rejected_claims': MembershipPayment.query.filter_by(status='rejected').count(),
        },
        'recent_transactions': [_transaction_payload(row) for row in recent_transactions],
        'recent_claims': [_claim_payload(row) for row in recent_payments],
    }
    return no_store(success(data))


@api_bp.route('/admin/finance/transactions', methods=['GET'])
@json_endpoint
@TRANSACTIONS_READ
def finance_transactions():
    pagination = get_pagination(max_per_page=100, default_per_page=25)
    query = ReceivedTransaction.query
    search = (request.args.get('query') or '').strip()
    if search:
        like = f'%{search}%'
        query = query.filter(or_(
            ReceivedTransaction.reference.ilike(like),
            ReceivedTransaction.reference_normalized.ilike(like),
        ))
    provider = (request.args.get('provider') or '').strip().lower()
    if provider:
        query = query.filter(ReceivedTransaction.provider == provider)
    status = (request.args.get('status') or '').strip().lower()
    if status:
        query = query.filter(ReceivedTransaction.status == status)
    received_on = (request.args.get('date') or '').strip()
    if received_on:
        query = query.filter(func.date(ReceivedTransaction.paid_at) == received_on)

    total = query.count()
    rows = (
        query.order_by(ReceivedTransaction.created_at.desc(), ReceivedTransaction.id.desc())
        .offset(pagination['offset']).limit(pagination['per_page']).all()
    )
    return no_store(success(
        {
            'items': [_transaction_payload(row) for row in rows],
            'total': total,
            'page': pagination['page'],
            'per_page': pagination['per_page'],
        }
    ))


@api_bp.route('/admin/finance/transactions', methods=['POST'])
@json_endpoint
@TRANSACTIONS_CREATE
def finance_create_transaction():
    payload = require_json()
    try:
        transaction, matched = record_received_transaction(
            current_user,
            {
                'provider': get_string(payload, 'provider', max_length=40),
                'reference': get_string(payload, 'reference', max_length=80),
                'amount': payload.get('amount'),
                'currency': payload.get('currency', 'TZS'),
                'recipient': get_string(payload, 'recipient', required=False, max_length=120),
                'note': get_string(payload, 'note', required=False, max_length=500),
                'paid_at': payload.get('paid_at') or None,
            },
        )
    except PaymentError as error:
        _payment_error(error)
    return no_store(success(
        {
            'transaction': _transaction_payload(transaction),
            'matched_payment_id': transaction.consumed_payment_id,
            'matched': matched,
        },
        status=201,
    ))


@api_bp.route('/admin/finance/transactions/<int:transaction_id>', methods=['GET'])
@json_endpoint
@TRANSACTIONS_READ
def finance_transaction_detail(transaction_id):
    transaction = ReceivedTransaction.query.get(transaction_id)
    if transaction is None:
        raise ApiError('That transaction does not exist.', status=404, code='NOT_FOUND')
    return no_store(success(_transaction_payload(transaction)))


@api_bp.route('/admin/finance/transactions/<int:transaction_id>/match', methods=['POST'])
@json_endpoint
@TRANSACTIONS_CREATE
def finance_match_transaction(transaction_id):
    try:
        payment, matched = reconcile_transaction(transaction_id, current_user)
    except PaymentError as error:
        _payment_error(error)
    return no_store(success({
        'matched': matched,
        'payment_id': payment.id if payment else None,
    }))


@api_bp.route('/admin/finance/transactions/<int:transaction_id>/reverse', methods=['POST'])
@json_endpoint
@api_permission_required('finance.transactions.correct')
def finance_reverse_transaction(transaction_id):
    payload = require_json()
    transaction = ReceivedTransaction.query.get(transaction_id)
    if transaction is None:
        raise ApiError('That transaction does not exist.', status=404, code='NOT_FOUND')
    try:
        reverse_transaction(current_user, transaction, get_string(payload, 'reason', max_length=500))
    except PaymentError as error:
        _payment_error(error)
    return no_store(success(_transaction_payload(transaction)))


@api_bp.route('/admin/finance/claims', methods=['GET'])
@json_endpoint
@PAYMENTS_REVIEW
def finance_claims():
    pagination = get_pagination(max_per_page=100, default_per_page=25)
    query = MembershipPayment.query
    status = (request.args.get('status') or '').strip().lower()
    if status == 'pending':
        query = query.filter(MembershipPayment.status == 'pending')
    elif status in ('approved', 'verified'):
        query = query.filter(MembershipPayment.status == 'verified')
    elif status == 'rejected':
        query = query.filter(MembershipPayment.status == 'rejected')
    method = (request.args.get('method') or '').strip().lower()
    if method:
        query = query.filter(MembershipPayment.claim_type == method)

    total = query.count()
    rows = (
        query.order_by(MembershipPayment.created_at.desc(), MembershipPayment.id.desc())
        .offset(pagination['offset']).limit(pagination['per_page']).all()
    )
    return no_store(success({
        'items': [_claim_payload(row) for row in rows],
        'total': total,
        'page': pagination['page'],
        'per_page': pagination['per_page'],
    }))


@api_bp.route('/admin/finance/claims/<int:payment_id>', methods=['GET'])
@json_endpoint
@PAYMENTS_REVIEW
def finance_claim_detail(payment_id):
    payment = MembershipPayment.query.get(payment_id)
    if payment is None:
        raise ApiError('That payment claim does not exist.', status=404, code='NOT_FOUND')
    return no_store(success(_claim_payload(payment)))


@api_bp.route('/admin/finance/claims/<int:payment_id>/evidence', methods=['GET'])
@json_endpoint
@PAYMENTS_REVIEW
def finance_claim_evidence(payment_id):
    payment = MembershipPayment.query.get(payment_id)
    if payment is None or not payment.evidence_path:
        raise ApiError('No evidence was uploaded for this claim.', status=404, code='NOT_FOUND')
    root = os.path.abspath(current_app.config.get('PAYMENT_EVIDENCE_FOLDER', ''))
    path = os.path.abspath(os.path.join(root, payment.evidence_path))
    if not path.startswith(root + os.sep) or not os.path.isfile(path):
        raise ApiError('The evidence file is unavailable.', status=404, code='NOT_FOUND')
    response = send_file(path, max_age=0)
    return no_store(response)


@api_bp.route('/admin/finance/claims/<int:payment_id>/approve', methods=['POST'])
@json_endpoint
@api_permission_required('finance.payments.approve')
def finance_approve_claim(payment_id):
    payload = get_optional_json()
    payment = MembershipPayment.query.get(payment_id)
    if payment is None:
        raise ApiError('That payment claim does not exist.', status=404, code='NOT_FOUND')
    transaction = None
    transaction_id = payload.get('transaction_id')
    if transaction_id not in (None, ''):
        transaction = ReceivedTransaction.query.get(get_int(payload, 'transaction_id', minimum=1))
        if transaction is None:
            raise ApiError('That transaction does not exist.', status=404, code='NOT_FOUND')
    try:
        payment, _ = approve_claim(current_user, payment, transaction=transaction)
    except PaymentError as error:
        _payment_error(error)
    return no_store(success(_claim_payload(payment)))


@api_bp.route('/admin/finance/claims/<int:payment_id>/reject', methods=['POST'])
@json_endpoint
@api_permission_required('finance.payments.reject')
def finance_reject_claim(payment_id):
    payload = require_json()
    payment = MembershipPayment.query.get(payment_id)
    if payment is None:
        raise ApiError('That payment claim does not exist.', status=404, code='NOT_FOUND')
    try:
        reject_claim(current_user, payment, get_string(payload, 'reason', max_length=500))
    except PaymentError as error:
        _payment_error(error)
    return no_store(success(_claim_payload(payment)))
