import type { Request, Response } from 'express';
import { createOrder, getOrder, listMyOrders, parseCreateOrderInput } from '../services/orderService';
import { startPayment, verifyPayment } from '../services/paymentService';

function userIdOf(req: Request): number {
  return req.auth!.userId;
}

function referenceOf(req: Request): string {
  return String(req.params.reference);
}

export async function placeOrder(req: Request, res: Response): Promise<void> {
  const input = parseCreateOrderInput(req.body);
  res.status(201).json({ order: await createOrder(userIdOf(req), input) });
}

export async function myOrders(req: Request, res: Response): Promise<void> {
  res.json({ orders: await listMyOrders(userIdOf(req)) });
}

export async function oneOrder(req: Request, res: Response): Promise<void> {
  const viewer = { userId: userIdOf(req), isAdmin: req.auth!.role === 'admin' };
  res.json({ order: await getOrder(referenceOf(req), viewer) });
}

export async function payOrder(req: Request, res: Response): Promise<void> {
  const callbackUrl = typeof req.body?.callbackUrl === 'string' ? req.body.callbackUrl : null;
  res.json(await startPayment(referenceOf(req), userIdOf(req), callbackUrl));
}

export async function verifyOrderPayment(req: Request, res: Response): Promise<void> {
  res.json({ order: await verifyPayment(referenceOf(req), userIdOf(req)) });
}