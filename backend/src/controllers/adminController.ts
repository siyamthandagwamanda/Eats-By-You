import type { Request, Response } from 'express';
import { idParam } from './accountControllers';
import {
  changeOrderStatus,
  createCategory,
  createMenuItem,
  deleteCategory,
  deleteMenuItem,
  getStats,
  listAllMenuItems,
  listRecentOrders,
  updateMenuItem,
  updateRestaurant,
} from '../services/adminService';
import { getRestaurant } from '../services/menuService';

export async function stats(req: Request, res: Response): Promise<void> {
  const days = [7, 14, 30].includes(Number(req.query.days)) ? Number(req.query.days) : 7;
  res.json(await getStats(days));
}

export async function orders(req: Request, res: Response): Promise<void> {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  res.json({ orders: await listRecentOrders(status) });
}

export async function orderStatus(req: Request, res: Response): Promise<void> {
  res.json({ order: await changeOrderStatus(String(req.params.reference), req.body) });
}

export async function menu(_req: Request, res: Response): Promise<void> {
  res.json(await listAllMenuItems());
}

export async function addMenuItem(req: Request, res: Response): Promise<void> {
  res.status(201).json(await createMenuItem(req.body));
}

export async function editMenuItem(req: Request, res: Response): Promise<void> {
  res.json(await updateMenuItem(idParam(req), req.body));
}

export async function removeMenuItem(req: Request, res: Response): Promise<void> {
  await deleteMenuItem(idParam(req));
  res.status(204).end();
}

export async function addCategory(req: Request, res: Response): Promise<void> {
  res.status(201).json(await createCategory(req.body));
}

export async function removeCategory(req: Request, res: Response): Promise<void> {
  await deleteCategory(idParam(req));
  res.status(204).end();
}

export async function editRestaurant(req: Request, res: Response): Promise<void> {
  await updateRestaurant(req.body);
  res.json({ restaurant: await getRestaurant() });
}