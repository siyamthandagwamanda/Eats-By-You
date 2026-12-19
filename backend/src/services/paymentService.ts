import { randomBytes } from 'node:crypto';
import { pool } from '../config/pool';
import { env } from '../config/env';
import { HttpError } from '../middleware/errorHandler';
import { getOrder } from './orderService';
import type { Order } from './orderService';

// PAYMENT_MODE=paystack (default): real Paystack test checkout.
// PAYMENT_MODE=mock: no Paystack account needed; /verify marks the order paid. For demos only.
const MOCK = process.env.PAYMENT_MODE === 'mock';
const PAYSTACK_API = 'https://api.paystack.co';

async function paystackRequest(path: string, init: RequestInit = {}): Promise<Record<string, unknown>> {
  if (env.paystackSecret === '') {
    throw new HttpError(503, 'PAYMENTS_UNAVAILABLE', 'Payments are not set up yet.');
  }
  let response: Response;
  try {
    response = await fetch(`${PAYSTACK_API}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${env.paystackSecret}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new HttpError(502, 'PAYMENT_PROVIDER_ERROR', 'Could not reach the payment provider. Try again.');
  }
  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok || body.status !== true) {
    throw new HttpError(502, 'PAYMENT_PROVIDER_ERROR', 'The payment provider rejected the request.');
  }
  return body.data as Record<string, unknown>;
}

async function findPayableOrder(reference: string, userId: number) {
  const result = await pool.query(
    `SELECT o.id, o.status, o.total_cents, u.email
       FROM orders o JOIN users u ON u.id = o.user_id
      WHERE o.reference = $1 AND o.user_id = $2`,
    [reference, userId],
  );
  const order = result.rows[0];
  if (order === undefined) {
    throw new HttpError(404, 'NOT_FOUND', 'Order not found.');
  }
  return order;
}

// Step 1: create a Paystack checkout page for the order. The app opens authorizationUrl.
export async function startPayment(
  reference: string,
  userId: number,
  callbackUrl: string | null,
): Promise<{ authorizationUrl: string | null; paymentRef: string; mock: boolean }> {
  const order = await findPayableOrder(reference, userId);
  if (order.status !== 'pending_payment') {
    throw new HttpError(409, 'NOT_PAYABLE', 'This order has already been paid or cancelled.');
  }

  const paymentRef = `${reference}-${randomBytes(3).toString('hex')}`;
  let authorizationUrl: string | null = null;

  if (!MOCK) {
    const data = await paystackRequest('/transaction/initialize', {
      method: 'POST',
      body: JSON.stringify({
        email: order.email,
        amount: order.total_cents, // Paystack wants the amount in cents
        currency: 'ZAR',
        reference: paymentRef,
        ...(callbackUrl ? { callback_url: callbackUrl } : {}),
      }),
    });
    authorizationUrl = data.authorization_url as string;
  }

  await pool.query(
    `INSERT INTO payments (order_id, provider, provider_ref, amount_cents, status)
     VALUES ($1, $2, $3, $4, 'pending')`,
    [order.id, MOCK ? 'mock' : 'paystack', paymentRef, order.total_cents],
  );

  return { authorizationUrl, paymentRef, mock: MOCK };
}

// Step 2: after the checkout page closes, ask Paystack what happened. Paid → ORD-02 (kitchen sees it).
export async function verifyPayment(reference: string, userId: number): Promise<Order> {
  const order = await findPayableOrder(reference, userId);
  if (order.status !== 'pending_payment') {
    return getOrder(reference, { userId }); // already handled, e.g. the user tapped verify twice
  }

  const paymentResult = await pool.query(
    `SELECT id, provider_ref, amount_cents FROM payments
      WHERE order_id = $1 AND status = 'pending' ORDER BY id DESC LIMIT 1`,
    [order.id],
  );
  const payment = paymentResult.rows[0];
  if (payment === undefined) {
    throw new HttpError(409, 'NOT_PAYABLE', 'Start the payment first.');
  }

  let paid = MOCK;
  if (!MOCK) {
    const data = await paystackRequest(`/transaction/verify/${encodeURIComponent(payment.provider_ref)}`);
    // Only accept the exact amount and currency we asked for
    paid = data.status === 'success' && data.amount === order.total_cents && data.currency === 'ZAR';
    if (!paid && data.status !== 'failed' && data.status !== 'abandoned') {
      throw new HttpError(409, 'PAYMENT_NOT_COMPLETE', 'The payment has not gone through yet.');
    }
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE payments SET status = $2::payment_status, paid_at = CASE WHEN $3 THEN now() END WHERE id = $1`,
      [payment.id, paid ? 'paid' : 'failed', paid],
    );
    if (paid) {
      await client.query(`UPDATE orders SET status = 'new' WHERE id = $1 AND status = 'pending_payment'`, [order.id]);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  if (!paid) {
    throw new HttpError(402, 'PAYMENT_FAILED', 'The payment failed. You can try again.');
  }
  return getOrder(reference, { userId });
}