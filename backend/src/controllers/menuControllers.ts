import type { Request, Response } from 'express';
import { HttpError } from '../middleware/errorHandler';
import { getMenu, getMenuItem, getRestaurant } from '../services/menuService';

export async function restaurant(_req: Request, res: Response): Promise<void> {
  res.json({ restaurant: await getRestaurant() });
}

export async function menu(_req: Request, res: Response): Promise<void> {
  res.json({ sections: await getMenu() });
}

export async function menuItem(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Meal id must be a positive whole number.');
  }
  res.json({ item: await getMenuItem(id) });
}