import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import {
  fetchOrdersSnapshot,
  OrderSyncEvent,
  pollOrderSync,
  startOrderSync,
  SyncPollResponse,
} from '../app/api/orderSync';
import type { CustomerOrder } from '../app/api/orderSync';

export type OrderSyncMode = 'orders' | 'catalog';

export interface UseOrderSyncOptions {
  token?: string;
  enabled?: boolean;
  /** orders = keep My Orders list in sync; catalog = only refresh product stock */
  mode?: OrderSyncMode;
  onCatalogChange?: () => void;
}

export function useOrderSync({
  token,
  enabled = true,
  mode = 'orders',
  onCatalogChange,
}: UseOrderSyncOptions) {
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [cursor, setCursor] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const cursorRef = useRef(0);

  const applyEvents = useCallback(
    (events: OrderSyncEvent[]) => {
      if (events.length === 0) {
        return;
      }

      let catalogChanged = false;

      if (mode === 'catalog') {
        if (events.some((e) => e.type === 'catalog.updated')) {
          onCatalogChange?.();
        }
        return;
      }

      const hasOrderEvent = events.some((e) => e.type.startsWith('order.'));
      if (hasOrderEvent && token) {
        void fetchOrdersSnapshot(token)
          .then((snapshot) => setOrders(snapshot))
          .catch(() => undefined);
        return;
      }

      setOrders((prev) => {
        let next = [...prev];

        for (const event of events) {
          if (event.type === 'catalog.updated') {
            catalogChanged = true;
            continue;
          }

          const orderId = event.orderId ?? event.payload.id;
          if (!orderId) {
            continue;
          }

          if (event.type === 'order.deleted') {
            next = next.filter((o) => o.id !== orderId);
            continue;
          }

          const payload = event.payload;
          const updated: CustomerOrder = {
            id: orderId,
            status: payload.status ?? 'Pending',
            paymentStatus: payload.paymentStatus,
            total: payload.total ?? 0,
            createdAt: payload.createdAt ?? null,
            items: payload.items,
            payment: payload.payment,
          };

          const idx = next.findIndex((o) => o.id === orderId);
          if (idx >= 0) {
            next[idx] = { ...next[idx], ...updated };
          } else {
            next = [updated, ...next];
          }
        }

        return next.sort((a, b) => b.id - a.id);
      });

      if (catalogChanged) {
        onCatalogChange?.();
      }
    },
    [mode, onCatalogChange, token],
  );

  const handleSyncPayload = useCallback(
    (payload: SyncPollResponse) => {
      cursorRef.current = Math.max(cursorRef.current, payload.cursor);
      setCursor(cursorRef.current);
      setLastSyncedAt(payload.serverTime);
      applyEvents(payload.events);
    },
    [applyEvents],
  );

  const loadSnapshot = useCallback(async () => {
    if (!token) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const poll = await pollOrderSync(token, cursorRef.current);
      if (mode === 'orders') {
        const snapshot = await fetchOrdersSnapshot(token);
        setOrders(snapshot);
      }
      handleSyncPayload(poll);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sync failed');
    } finally {
      setLoading(false);
    }
  }, [token, mode, handleSyncPayload]);

  useEffect(() => {
    if (!token || !enabled) {
      return undefined;
    }

    void loadSnapshot();

    const stop = startOrderSync(token, cursorRef.current, handleSyncPayload, (err) => {
      setError(err.message);
    });

    const onAppState = (state: AppStateStatus) => {
      if (state === 'active') {
        void pollOrderSync(token, cursorRef.current)
          .then(handleSyncPayload)
          .catch(() => undefined);
      }
    };

    const sub = AppState.addEventListener('change', onAppState);

    return () => {
      stop();
      sub.remove();
    };
  }, [token, enabled, loadSnapshot, handleSyncPayload]);

  return {
    orders,
    cursor,
    loading,
    error,
    lastSyncedAt,
    reload: loadSnapshot,
  };
}
