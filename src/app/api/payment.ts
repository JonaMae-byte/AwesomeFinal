import { apiRequest } from './client';
import type { CartLine, PlacedOrder } from './ordering';

export type PayMongoMethodId = 'gcash' | 'maya' | 'card' | 'grab_pay';
export type OfflineMethodId = 'pickup' | 'cod';
export type PaymentMethodId = PayMongoMethodId | OfflineMethodId;

export interface PaymentMethodOption {
  id: PaymentMethodId;
  label: string;
  provider: 'paymongo' | 'offline';
}

export interface PaymentRecord {
  id: number;
  orderId: number | null;
  paymentMethod: string;
  status: string;
  amount: number;
  transactionId: string | null;
  redirectUrl: string | null;
  failureMessage: string | null;
}

export interface PayMongoCheckoutResult {
  message: string;
  payment: PaymentRecord;
  order: PlacedOrder & { paymentStatus?: string };
  redirectUrl: string;
}

export async function fetchPaymentMethods(token: string): Promise<{
  methods: PaymentMethodOption[];
  paymongoEnabled: boolean;
}> {
  const data = await apiRequest<{
    success: boolean;
    methods: PaymentMethodOption[];
    paymongoEnabled?: boolean;
  }>('/ordering/payments/methods', { token, fallbackError: 'Could not load payment methods' });

  const methods = data.methods ?? [];
  const paymongoEnabled =
    data.paymongoEnabled ?? methods.some((m) => m.provider === 'paymongo');

  return { methods, paymongoEnabled };
}

const OFFLINE_METHODS: PaymentMethodOption[] = [
  { id: 'pickup', label: 'Pay on pickup', provider: 'offline' },
  { id: 'cod', label: 'Cash on delivery', provider: 'offline' },
];

/** Fallback when the methods API is unavailable (offline checkout only). */
export function offlinePaymentMethodsOnly(): PaymentMethodOption[] {
  return [...OFFLINE_METHODS];
}

export async function paymongoCheckout(
  token: string,
  items: CartLine[],
  paymentMethod: PayMongoMethodId,
): Promise<PayMongoCheckoutResult> {
  const data = await apiRequest<{
    success: boolean;
    message: string;
    payment: PaymentRecord;
    order: PlacedOrder & { paymentStatus?: string };
    redirectUrl: string;
  }>('/ordering/payments/paymongo/checkout', {
    method: 'POST',
    token,
    body: { items, paymentMethod },
    fallbackError: 'Could not start PayMongo payment',
  });

  return {
    message: data.message,
    payment: data.payment,
    order: data.order,
    redirectUrl: data.redirectUrl,
  };
}

export async function fetchPaymentStatus(
  token: string,
  paymentId: number,
): Promise<{ payment: PaymentRecord; order: PlacedOrder | null }> {
  const data = await apiRequest<{
    success: boolean;
    payment: PaymentRecord;
    order: PlacedOrder | null;
  }>(`/ordering/payments/${paymentId}/status`, {
    token,
    fallbackError: 'Could not check payment status',
  });

  return { payment: data.payment, order: data.order };
}
