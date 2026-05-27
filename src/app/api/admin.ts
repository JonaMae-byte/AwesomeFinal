import { apiRequest } from './client';
import { SyncPollResponse } from './orderSync';
import { API_BASE_URL } from '../../config/api';
import { parseJsonBody } from './http';

export const ADMIN_STATS_POLL_MS = 8000;

export interface DashboardNotification {
  type: string;
  severity: string;
  title: string;
  message: string;
  timestamp: string;
}

export interface DashboardTopProduct {
  name: string;
  ordersCount: number;
  revenue: number;
}

export interface DashboardScheduleItem {
  productName: string;
  qty: number;
  price: number;
  subtotal: number;
}

export interface DashboardScheduleOrder {
  id: number;
  customerName: string | null;
  status: string;
  createdAt: string;
  items: DashboardScheduleItem[];
}

export interface DashboardLowStock {
  productName: string;
  quantity: number;
  stockId: number | null;
}

export interface AdminDashboardStats {
  success: boolean;
  totalOrders: number;
  pendingOrders: number;
  revenue: number;
  lowStockCount: number;
  lowStockThreshold: number;
  lowStocks: DashboardLowStock[];
  topProducts: DashboardTopProduct[];
  printingSchedule: DashboardScheduleOrder[];
  notifications: DashboardNotification[];
  recentOrders: Array<{
    id: number;
    customerName: string | null;
    status: string;
    createdAt: string | null;
  }>;
}

export type OrderAdminAction = 'process' | 'complete' | 'cancel';

export interface ActivityLogEntry {
  action: string;
  user: string;
  role: string;
  details: string;
  createdAt: string;
}

export interface ActivityLogsResponse {
  success: boolean;
  logs: ActivityLogEntry[];
}

export async function fetchActivityLogs(token: string): Promise<ActivityLogEntry[]> {
  const data = await apiRequest<ActivityLogsResponse>('/activity/logs', {
    token,
    fallbackError: 'Could not load activity logs',
  });
  return Array.isArray(data.logs) ? data.logs : [];
}

export async function fetchAdminDashboard(token: string): Promise<AdminDashboardStats> {
  return apiRequest<AdminDashboardStats>('/admin/dashboard', {
    token,
    fallbackError: 'Could not load dashboard',
  });
}

export async function pollAdminSync(token: string, cursor: number): Promise<SyncPollResponse> {
  return apiRequest<SyncPollResponse>(
    `/admin/sync/poll?cursor=${encodeURIComponent(String(cursor))}`,
    { token, fallbackError: 'Sync failed' },
  );
}

export async function updateOrderStatus(
  token: string,
  orderId: number,
  action: OrderAdminAction,
): Promise<{ success: boolean; message: string }> {
  return apiRequest(`/admin/orders/${orderId}/status`, {
    method: 'POST',
    token,
    body: { action },
    fallbackError: 'Could not update order',
  });
}

export function startAdminSync(
  token: string,
  initialCursor: number,
  onSync: (payload: SyncPollResponse) => void,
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
      apply(await pollAdminSync(token, cursor));
    } catch (e) {
      onError?.(e instanceof Error ? e : new Error('Admin sync failed'));
    }
  };

  const startPolling = () => {
    if (pollTimer) {
      return;
    }
    void runPoll();
    pollTimer = setInterval(runPoll, 3000);
  };

  const runStream = async () => {
    abortStream = new AbortController();
    const url = `${API_BASE_URL.replace(/\/$/, '')}/admin/sync/stream?cursor=${cursor}`;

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
          try {
            apply(JSON.parse(dataLine.replace(/^data:\s*/, '')) as SyncPollResponse);
          } catch {
            // ignore
          }
        }
      }
    } catch (e) {
      if (!stopped && !(e instanceof Error && e.name === 'AbortError')) {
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
