import type { Dispatch } from '@reduxjs/toolkit';
import { ApiError, apiRequest } from '../utils/apiRequest';
import { clearToken } from '../utils/tokenStorage';
import { sessionExpired } from './authSlice';


type ThunkTools = {
  getState: () => unknown;
  dispatch: Dispatch;
};

type CallOptions = Omit<NonNullable<Parameters<typeof apiRequest>[1]>, 'token'>;


export async function callAsUser<T>(tools: ThunkTools, path: string, options: CallOptions = {}): Promise<T> {
  const token = (tools.getState() as { auth: { token: string | null } }).auth.token;
  if (!token) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Sign in to continue.');
  }

  try {
    return await apiRequest<T>(path, { ...options, token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      await clearToken();
      tools.dispatch(sessionExpired());
    }
    throw error;
  }
}