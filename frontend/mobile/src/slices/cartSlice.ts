import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { MealSelection } from '../../src/utils/mealSelection'
import { lineKey } from '../../src/utils/mealSelection';

export interface CartLine {
  key: string;              
  menuItemId: number;
  name: string;
  imageUrl: string | null;
  isCraft: boolean;
  selection: MealSelection; 
  summary: string;         
  unitPriceCents: number; 
  quantity: number;
}


export type NewCartLine = Omit<CartLine, 'key'>;

interface CartState {
  lines: CartLine[];
}

const initialState: CartState = { lines: [] };
const MAX_QUANTITY = 50; 


function addOrMerge(lines: CartLine[], line: NewCartLine): void {
  const key = lineKey(line.menuItemId, line.selection);
  const existing = lines.find((current) => current.key === key);
  if (existing) {
    existing.quantity = Math.min(MAX_QUANTITY, existing.quantity + line.quantity);
  } else {
    lines.push({ ...line, key, quantity: Math.min(MAX_QUANTITY, line.quantity) });
  }
}

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart(state, action: PayloadAction<NewCartLine>) {
      addOrMerge(state.lines, action.payload);
    },
    
    setQuantity(state, action: PayloadAction<{ key: string; quantity: number }>) {
      const { key, quantity } = action.payload;
      if (quantity <= 0) {
        state.lines = state.lines.filter((line) => line.key !== key);
        return;
      }
      const line = state.lines.find((current) => current.key === key);
      if (line) line.quantity = Math.min(MAX_QUANTITY, quantity);
    },
    removeLine(state, action: PayloadAction<string>) {
      state.lines = state.lines.filter((line) => line.key !== action.payload);
    },

    replaceLine(state, action: PayloadAction<{ oldKey: string; line: NewCartLine }>) {
      state.lines = state.lines.filter((line) => line.key !== action.payload.oldKey);
      addOrMerge(state.lines, action.payload.line);
    },
    clearCart(state) {
      state.lines = [];
    },
  },
});

export const { addToCart, setQuantity, removeLine, replaceLine, clearCart } = cartSlice.actions;
export default cartSlice.reducer;


export function cartCount(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

export function cartSubtotalCents(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0);
}