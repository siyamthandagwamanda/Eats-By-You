import type { Request, Response } from 'express';
import {
  getUser,
  login,
  parseLoginInput,
  parseProfileInput,
  parseRegisterInput,
  register,
  updateProfile,
} from '../services/authService';


function userIdOf(req: Request): number {
  return req.auth!.userId;
}

export async function registerUser(req: Request, res: Response): Promise<void> {
  const input = parseRegisterInput(req.body);
  res.status(201).json(await register(input));
}

export async function loginUser(req: Request, res: Response): Promise<void> {
  const { email, password } = parseLoginInput(req.body);
  res.json(await login(email, password));
}

export async function loginAdmin(req: Request, res: Response): Promise<void> {
  const { email, password } = parseLoginInput(req.body);
  res.json(await login(email, password, 'admin'));
}

export async function me(req: Request, res: Response): Promise<void> {
  res.json({ user: await getUser(userIdOf(req)) });
}

export async function editProfile(req: Request, res: Response): Promise<void> {
  const input = parseProfileInput(req.body);
  res.json({ user: await updateProfile(userIdOf(req), input) });
}