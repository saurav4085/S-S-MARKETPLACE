import { BadGatewayException, BadRequestException, ConflictException, ServiceUnavailableException } from '@nestjs/common';
import { db } from './db';
import { signatureMatches } from './security';

export function paymentMode() {
  if (process.env.PAYMENT_MODE === 'demo' && process.env.NODE_ENV !== 'production') return 'demo';
  if (process.env.PAYMENT_MODE === 'razorpay' && process.env.RAZORPAY_KEY_ID?.startsWith('rzp_test_') && process.env.RAZORPAY_KEY_SECRET) return 'razorpay';
  return 'disabled';
}

type GatewayPayment = { id: string; order_id: string; amount: number; currency: string; status: string };

async function gateway<T>(path: string, data?: object): Promise<T> {
  if (paymentMode() !== 'razorpay') throw new ServiceUnavailableException('Razorpay test checkout is unavailable.');
  const credentials = Buffer.from(process.env.RAZORPAY_KEY_ID + ':' + process.env.RAZORPAY_KEY_SECRET).toString('base64');
  try {
    const response = await fetch('https://api.razorpay.com/v1/' + path, {
      method: data ? 'POST' : 'GET',
      headers: { Authorization: 'Basic ' + credentials, 'Content-Type': 'application/json' },
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error('Gateway error');
    return await response.json() as T;
  } catch {
    throw new BadGatewayException('The payment provider could not be reached. Retry from My orders.');
  }
}

export async function preparePayment(order: { id: string; total: number; providerOrder: string | null }) {
  let providerOrder = order.providerOrder;
  if (!providerOrder) {
    const gatewayOrder = await gateway<{ id: string }>('orders', { amount: order.total, currency: 'INR', receipt: order.id });
    await db.order.updateMany({ where: { id: order.id, providerOrder: null }, data: { providerOrder: gatewayOrder.id } });
    const saved = await db.order.findUniqueOrThrow({ where: { id: order.id }, select: { providerOrder: true } });
    providerOrder = saved.providerOrder;
  }
  return { providerOrder, amount: order.total, currency: 'INR', key: process.env.RAZORPAY_KEY_ID };
}

async function capture(payment: GatewayPayment) {
  const order = await db.order.findUnique({ where: { providerOrder: payment.order_id } });
  if (!order) return false;
  if (payment.currency !== 'INR' || payment.amount !== order.total) throw new BadRequestException('Payment amount does not match.');
  if (payment.status !== 'captured') throw new ConflictException('Payment is awaiting capture. Check My orders shortly.');
  const update = await db.order.updateMany({
    where: { id: order.id, paymentState: 'PENDING' },
    data: { paymentState: 'PAID', providerPayment: payment.id }
  });
  if (!update.count) {
    const current = await db.order.findUniqueOrThrow({ where: { id: order.id } });
    if (current.providerPayment !== payment.id) throw new ConflictException('This order has a different recorded payment.');
  }
  return true;
}

export async function verifyPayment(order: { providerOrder: string | null }, proof: {
  razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string;
}) {
  if (paymentMode() !== 'razorpay') throw new ServiceUnavailableException('Razorpay test checkout is unavailable.');
  if (!order.providerOrder || proof.razorpay_order_id !== order.providerOrder ||
      !signatureMatches(process.env.RAZORPAY_KEY_SECRET!, order.providerOrder + '|' + proof.razorpay_payment_id, proof.razorpay_signature)) {
    throw new BadRequestException('Payment verification failed.');
  }
  const payment = await gateway<GatewayPayment>('payments/' + proof.razorpay_payment_id);
  if (payment.order_id !== order.providerOrder || payment.id !== proof.razorpay_payment_id || !(await capture(payment))) {
    throw new BadRequestException('Payment does not match this order.');
  }
}

export async function receiveWebhook(raw: Buffer | undefined, signature: string, event: {
  event?: string; payload?: { payment?: { entity?: GatewayPayment } };
} | undefined) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (paymentMode() !== 'razorpay' || !secret || !raw || !signatureMatches(secret, raw, signature)) {
    throw new BadRequestException('Webhook authentication failed.');
  }
  const payment = event?.payload?.payment?.entity;
  if (event?.event === 'payment.captured' && payment?.order_id && payment.id) await capture(payment);
  return { accepted: true };
}
