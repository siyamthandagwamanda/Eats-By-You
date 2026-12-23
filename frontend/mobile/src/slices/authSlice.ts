//This is the app's memory of who is signed in.

import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { ApiError, apiRequest } from '../utils/apiRequest';
import { clearToken, loadToken, saveToken } from '../utils/tokenStorage';
import type { AuthResult, RegisterInput, User } from '../types/api';

interface AuthState {
  user: User | null;
  token: string | null;
  restored: boolean; 
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  token: null,
  restored: false,
  loading: false,
  error: null,
};

function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Something went wrong. Please try again.';
}


export const restoreSession = createAsyncThunk('auth/restoreSession', async (): Promise<AuthResult | null> => {
  const token = await loadToken();
  if (!token) return null;

  try {
    const { user } = await apiRequest<{ user: User }>('/auth/me', { token });
    return { token, user };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      await clearToken();
    }
    return null;
  }
});

export const signIn = createAsyncThunk<
  AuthResult,
  { email: string; password: string; admin?: boolean },
  { rejectValue: string }
>('auth/signIn', async ({ email, password, admin }, { rejectWithValue }) => {
  try {
    const result = await apiRequest<AuthResult>(admin ? '/auth/admin/login' : '/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    await saveToken(result.token);
    return result;
  } catch (error) {
    return rejectWithValue(messageOf(error));
  }
});

export const register = createAsyncThunk<AuthResult, RegisterInput, { rejectValue: string }>(
  'auth/register',
  async (input, { rejectWithValue }) => {
    try {
      const result = await apiRequest<AuthResult>('/auth/register', { method: 'POST', body: input });
      await saveToken(result.token);
      return result;
    } catch (error) {
      return rejectWithValue(messageOf(error));
    }
  },
);

export const signOut = createAsyncThunk('auth/signOut', async () => {
  await clearToken();
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null;
    },

    sessionExpired(state) {
      state.user = null;
      state.token = null;
      state.error = 'Your session has ended. Please sign in again.';
    },
   
    userUpdated(state, action: PayloadAction<User>) {
      state.user = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.restored = true;
        state.user = action.payload?.user ?? null;
        state.token = action.payload?.token ?? null;
      })
      .addCase(restoreSession.rejected, (state) => {
        state.restored = true;
      });

   
    for (const thunk of [signIn, register]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.loading = true;
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.loading = false;
          state.user = action.payload.user;
          state.token = action.payload.token;
        })
        .addCase(thunk.rejected, (state, action) => {
          state.loading = false;
          state.error = action.payload ?? 'Something went wrong. Please try again.';
        });
    }

    builder.addCase(signOut.fulfilled, (state) => {
      state.user = null;
      state.token = null;
      state.error = null;
    });
  },
});

export const { clearAuthError, sessionExpired, userUpdated } = authSlice.actions;
export default authSlice.reducer;