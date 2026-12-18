export type OrderStatus = 'pending_payment' | 'new' | 'being_crafted' | 'out_for_delivery' | 'delivered' | 'cancelled';
export type PaymentStatus = 'pending' | 'paid' | 'failed';

export const ORDER_CODES: Record<OrderStatus, string> = {
  pending_payment: 'ORD-01',
  new: 'ORD-02',
  being_crafted: 'ORD-03',
  out_for_delivery: 'ORD-04',
  delivered: 'ORD-05',
  cancelled: 'ORD-09',
};

export const PAYMENT_CODES: Record<PaymentStatus, string> = {
  pending: 'PAY-01',
  paid: 'PAY-02',
  failed: 'PAY-03',
};


export const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ['cancelled'],
  new: ['being_crafted', 'cancelled'],
  being_crafted: ['out_for_delivery', 'cancelled'],
  out_for_delivery: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};