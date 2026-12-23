
export type Role = 'customer' | 'admin';

export interface User {
  id: number;
  email: string;
  name: string;
  surname: string;
  phone: string;
  role: Role;
}

export interface AuthResult {
  token: string;
  user: User;
}

export interface RegisterInput {
  email: string;
  password: string;
  name: string;
  surname: string;
  phone: string;
  address: { street: string; suburb?: string; city: string; postalCode: string };
  card: { holderName: string; number: string; cvc: string; expMonth: number; expYear: number };
}


export interface Restaurant {
  name: string;
  phone: string | null;
  address: string | null;
  deliveryFeeCents: number;
  openingHours: Record<string, string>;
}

export interface MenuCard {
  id: number;
  name: string;
  description: string;
  priceCents: number;
  imageUrl: string | null;
  isCraft: boolean;
  isEditable: boolean;
}

export interface MenuSection {
  id: number;
  name: string;
  items: MenuCard[];
}

export interface RecipeIngredient {
  ingredientId: number;
  name: string;
  removable: boolean;
  maxExtra: number;
  extraPriceCents: number;
}

export interface Option {
  id: number;
  label: string;
  priceCents: number;
}

export interface OptionGroup {
  id: number;
  title: string;
  kind: 'single' | 'multi';
  minSelect: number;
  maxSelect: number;
  priceMode: 'included' | 'addon';
  options: Option[];
}

export interface MenuItemDetail extends MenuCard {
  categoryId: number;
  categoryName: string;
  recipe: RecipeIngredient[];
  optionGroups: OptionGroup[];
}


export interface Address {
  id: number;
  label: string;
  street: string;
  suburb: string | null;
  city: string;
  postalCode: string;
  isDefault: boolean;
}

export interface Card {
  id: number;
  holderName: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
  isDefault: boolean;
}



export type OrderStatus = 'pending_payment' | 'new' | 'being_crafted' | 'out_for_delivery' | 'delivered' | 'cancelled';

export interface IngredientEdit {
  ingredientId: number;
  action: 'remove' | 'extra';
  quantity?: number;
}


export interface OrderLineInput {
  menuItemId: number;
  quantity: number;
  optionIds: number[];
  ingredientEdits: IngredientEdit[];
}

export interface CreateOrderInput {
  addressId: number;
  cardId: number | null;
  note?: string;
  items: OrderLineInput[];
}

export interface OrderChoice {
  type: 'option' | 'ingredient_removed' | 'ingredient_extra';
  group: string;
  label: string;
  quantity: number;
  priceCents: number;
}

export interface OrderItem {
  menuItemId: number | null;
  kind: 'menu' | 'edited' | 'crafted';
  name: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  choices: OrderChoice[];
}

export interface Order {
  reference: string;
  status: OrderStatus;
  statusCode: string; 
  customerName: string;
  customerPhone: string;
  dropOffAddress: string;
  cardBrand: string | null;
  cardLast4: string | null;
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  note: string | null;
  createdAt: string;
  items: OrderItem[];
}

export interface PaymentStart {
  authorizationUrl: string | null; 
  paymentRef: string;
  mock: boolean;
}

export interface ApiErrorBody {
  error: { code: string; message: string };
}