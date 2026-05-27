import { API_BASE_URL } from '../../config/api';
import { parseJsonBody } from './http';

export const SYNC_POLL_MS = 3000;

export type OrderSyncEventType =
  | 'order.created'
  | 'order.updated'
  | 'order.deleted'
  | 'catalog.updated';

export interface OrderSyncEventPayload {
  id?: number;
  status?: string;
  paymentStatus?: string | null;
  customerName?: string;
  createdAt?: string | null;
  total?: number;
  items?: Array<{ productName?: string; quantity?: number; subtotal?: number }>;
  payment?: OrderPaymentInfo | null;
  adminRow?: Record<string, unknown>;
  reason?: string;
}

export interface OrderSyncEvent {
  id: number;
  type: OrderSyncEventType;
  orderId: number | null;
  userId: number | null;
  payload: OrderSyncEventPayload;
  createdAt: string;
}

export interface SyncPollResponse {
  success: boolean;
  cursor: number;
  serverTime: string;
  events: OrderSyncEvent[];
}

export interface OrderPaymentInfo {
  id?: number;
  method?: string;
  status?: string;
  transactionId?: string | null;
  amount?: number;
}

export interface CustomerOrder {
  id: number;
  status: string;
  paymentStatus?: string | null;
  total: number;
  createdAt: string | null;
  items?: OrderSyncEventPayload['items'];
  payment?: OrderPaymentInfo | null;
}

async function syncFetch<T>(
  path: string,
  token: string,
  options: { method?: string; signal?: AbortSignal } = {},
): Promise<T> {
  const url = `${API_BASE_URL.replace(/\/$/, '')}${path}`;
  const response = await fetch(url, {
    method: options.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    signal: options.signal,
  });

  const text = await response.text();
  const data = parseJsonBody(text, response.status);

  if (!response.ok || data.success === false) {
    const message =
      typeof data.message === 'string' ? data.message : `Sync failed (${response.status})`;
    throw new Error(message);
  }

  return data as T;
}

export async function pollOrderSync(token: string, cursor: number): Promise<SyncPollResponse> {
  return syncFetch<SyncPollResponse>(
    `/ordering/sync/poll?cursor=${encodeURIComponent(String(cursor))}`,
    token,
  );
}

export async function fetchOrdersSnapshot(token: string): Promise<CustomerOrder[]> {
  const data = await syncFetch<{ success: boolean; orders: CustomerOrder[] }>(
    '/ordering/sync/orders-snapshot',
    token,
  );
  return data.orders ?? [];
}

export type SyncHandler = (response: SyncPollResponse) => void;

/**
 * SSE stream with automatic fallback to polling when the stream is unavailable.
 */
export function startOrderSync(
  token: string,
  initialCursor: number,
  onSync: SyncHandler,
  onError?: (error: Error) => void,
): () => void {
  let cursor = initialCursor;
  let stopped = false;
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let abortStream: AbortController | null = null;

  const apply = (payload: SyncPollResponse) => {
    cursor = Math.max(cursor, payload.cursor);
    onSync(payload);
  };

  const runPoll = async () => {
    if (stopped) {
      return;
    }
    try {
      apply(await pollOrderSync(token, cursor));
    } catch (e) {
      onError?.(e instanceof Error ? e : new Error('Sync poll failed'));
    }
  };

  const startPolling = () => {
    if (pollTimer) {
      return;
    }
    void runPoll();
    pollTimer = setInterval(runPoll, SYNC_POLL_MS);
  };

  const runStream = async () => {
    abortStream = new AbortController();
    const url = `${API_BASE_URL.replace(/\/$/, '')}/ordering/sync/stream?cursor=${cursor}`;

    try {
      const response = await fetch(url, {
        headers: {
          Accept: 'text/event-stream',
          Authorization: `Bearer ${token}`,
        },
        signal: abortStream.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(`SSE unavailable (${response.status})`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (!stopped) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() ?? '';

        for (const chunk of chunks) {
          const dataLine = chunk.split('\n').find((line) => line.startsWith('data:'));
          if (!dataLine) {
            continue;
          }
          const json = dataLine.replace(/^data:\s*/, '');
          try {
            apply(JSON.parse(json) as SyncPollResponse);
          } catch {
            // ignore malformed chunk
          }
        }
      }
    } catch (e) {
      if (!stopped && !(e instanceof Error && e.name === 'AbortError')) {
        if (__DEV__) {
          console.log('[orderSync] SSE fallback to polling', e);
        }
        startPolling();
      }
    }
  };

  void runStream();

  return () => {
    stopped = true;
    abortStream?.abort();
    if (pollTimer) {
      clearInterval(pollTimer);
    }
  };
}
