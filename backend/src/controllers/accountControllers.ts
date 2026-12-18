import type { Request, Response } from 'express';
import { HttpError } from '../middleware/errorHandler';
import { addAddress, addCard, deleteAddress, deleteCard, listAddresses, listCards } from '../services/accountService';

function userIdOf(req: Request): number {
  return req.auth!.userId;
}

export function idParam(req: Request): number {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Id must be a positive whole number.');
  }
  return id;
}

export async function getAddresses(req: Request, res: Response): Promise<void> {
  res.json({ addresses: await listAddresses(userIdOf(req)) });
}

export async function postAddress(req: Request, res: Response): Promise<void> {
  res.status(201).json({ address: await addAddress(userIdOf(req), req.body) });
}

export async function removeAddress(req: Request, res: Response): Promise<void> {
  await deleteAddress(userIdOf(req), idParam(req));
  res.status(204).end();
}

export async function getCards(req: Request, res: Response): Promise<void> {
  res.json({ cards: await listCards(userIdOf(req)) });
}

export async function postCard(req: Request, res: Response): Promise<void> {
  res.status(201).json({ card: await addCard(userIdOf(req), req.body) });
}

export async function removeCard(req: Request, res: Response): Promise<void> {
  await deleteCard(userIdOf(req), idParam(req));
  res.status(204).end();
}