import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { ApiError, apiRequest } from '../utils/apiRequest';
import type { MenuSection } from '../types/api';

interface MenuState {
  sections: MenuSection[];
  loading: boolean;
  error: string | null;
}

const initialState: MenuState = {
  sections: [],
  loading: false,
  error: null,
};

// Public: guests can browse, so no token is needed
export const fetchMenu = createAsyncThunk<MenuSection[], void, { rejectValue: string }>(
  'menu/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const { sections } = await apiRequest<{ sections: MenuSection[] }>('/menu');
      return sections;
    } catch (error) {
      return rejectWithValue(error instanceof ApiError ? error.message : 'Could not load the menu.');
    }
  },
);

const menuSlice = createSlice({
  name: 'menu',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchMenu.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMenu.fulfilled, (state, action) => {
        state.loading = false;
        state.sections = action.payload;
      })
      .addCase(fetchMenu.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? 'Could not load the menu.';
      });
  },
});

export default menuSlice.reducer;