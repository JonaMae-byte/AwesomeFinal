import { apiRequest } from './client';

export interface ProductCategory {
  id: number;
  name: string;
}

export interface OrderingProduct {
  id: number;
  name: string;
  description: string;
  price: number;
  imageUrl: string | null;
  categoryId: number | null;
  categoryName: string;
  stockQty: number;
  inStock: boolean;
}

export interface CartLine {
  productId: number;
  quantity: number;
}

export interface OrderLineItem {
  productName?: string;
  quantity?: number;
  subtotal?: number;
}

export interface PlacedOrder {
  id: number;
  status: string;
  total: number;
  createdAt: string | null;
  items?: OrderLineItem[];
}

export async function fetchOrderingCatalog(token: string): Promise<{
  products: OrderingProduct[];
  categories: ProductCategory[];
}> {
  const data = await apiRequest<{
    success: boolean;
    products: OrderingProduct[];
    categories: ProductCategory[];
  }>('/ordering/products', { token, fallbackError: 'Could not load products' });

  return {
    products: data.products ?? [],
    categories: data.categories ?? [],
  };
}

export async function checkoutOrder(
  token: string,
  items: CartLine[],
): Promise<{ message: string; order: PlacedOrder }> {
  const data = await apiRequest<{
    success: boolean;
    message: string;
    order: PlacedOrder;
  }>('/ordering/checkout', {
    method: 'POST',
    token,
    body: { items },
    fallbackError: 'Checkout failed',
  });

  return {
    message: data.message ?? 'Order placed successfully!',
    order: data.order,
  };
}

export async function fetchMyOrders(token: string): Promise<PlacedOrder[]> {
  const data = await apiRequest<{
    success: boolean;
    orders: PlacedOrder[];
  }>('/ordering/orders', { token, fallbackError: 'Could not load orders' });

  return (data.orders ?? []).map((o) => ({
    id: o.id,
    status: o.status,
    total: o.total,
    createdAt: o.createdAt,
    items: o.items,
  }));
}
