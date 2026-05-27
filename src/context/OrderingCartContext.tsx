import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { OrderingProduct } from '../app/api/ordering';

export type CartMap = Record<number, number>;

interface OrderingCartContextValue {
  cart: CartMap;
  cartCount: number;
  addToCart: (product: OrderingProduct, qty?: number) => string | null;
  changeQty: (product: OrderingProduct, delta: number) => string | null;
  clearCart: () => void;
}

const OrderingCartContext = createContext<OrderingCartContextValue | null>(null);

function cartStorageKey(username: string): string {
  return `ordering_cart_v1_${username}`;
}

export const OrderingCartProvider: React.FC<{
  username: string;
  children: React.ReactNode;
}> = ({ username, children }) => {
  const [cart, setCart] = useState<CartMap>({});
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setHydrated(false);
    void (async () => {
      try {
        const raw = await AsyncStorage.getItem(cartStorageKey(username));
        if (!cancelled && raw) {
          const parsed = JSON.parse(raw) as CartMap;
          if (parsed && typeof parsed === 'object') {
            setCart(parsed);
          }
        }
      } catch {
        // ignore corrupt storage
      } finally {
        if (!cancelled) {
          setHydrated(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [username]);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    void AsyncStorage.setItem(cartStorageKey(username), JSON.stringify(cart));
  }, [cart, username, hydrated]);

  const cartCount = useMemo(
    () => Object.values(cart).reduce((sum, qty) => sum + qty, 0),
    [cart],
  );

  const addToCart = useCallback(
    (product: OrderingProduct, qty = 1): string | null => {
      if (!product.inStock) {
        return 'Product is out of stock';
      }
      const current = cart[product.id] ?? 0;
      const next = Math.min(product.stockQty, current + qty);
      if (next <= current) {
        return `Only ${product.stockQty} available`;
      }
      setCart((prev) => ({ ...prev, [product.id]: next }));
      return `"${product.name}" added to cart`;
    },
    [cart],
  );

  const changeQty = useCallback(
    (product: OrderingProduct, delta: number): string | null => {
      const current = cart[product.id] ?? 0;
      const next = current + delta;
      if (next <= 0) {
        setCart((prev) => {
          const copy = { ...prev };
          delete copy[product.id];
          return copy;
        });
        return null;
      }
      if (next > product.stockQty) {
        return `Only ${product.stockQty} available`;
      }
      setCart((prev) => ({ ...prev, [product.id]: next }));
      return null;
    },
    [cart],
  );

  const clearCart = useCallback(() => setCart({}), []);

  const value = useMemo(
    () => ({ cart, cartCount, addToCart, changeQty, clearCart }),
    [cart, cartCount, addToCart, changeQty, clearCart],
  );

  return (
    <OrderingCartContext.Provider value={value}>{children}</OrderingCartContext.Provider>
  );
};

export function useOrderingCart(): OrderingCartContextValue {
  const ctx = useContext(OrderingCartContext);
  if (!ctx) {
    throw new Error('useOrderingCart must be used within OrderingCartProvider');
  }
  return ctx;
}
