import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import {
  AdminDashboardStats,
  ADMIN_STATS_POLL_MS,
  fetchAdminDashboard,
  pollAdminSync,
  startAdminSync,
} from '../app/api/admin';
import { SyncPollResponse } from '../app/api/orderSync';

export function useAdminDashboard(token?: string, enabled = true) {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const cursorRef = useRef(0);

  const loadStats = useCallback(
    async (showSpinner = true) => {
      if (!token) {
        return;
      }
      if (showSpinner) {
        setLoading(true);
      }
      try {
        const data = await fetchAdminDashboard(token);
        setStats(data);
        setError(null);
        setLive(true);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load dashboard');
      } finally {
        if (showSpinner) {
          setLoading(false);
        }
      }
    },
    [token],
  );

  const handleSync = useCallback(
    (payload: SyncPollResponse) => {
      cursorRef.current = Math.max(cursorRef.current, payload.cursor);
      const needsRefresh = payload.events.some(
        (e) =>
          e.type.startsWith('order.') ||
          e.type === 'catalog.updated',
      );
      if (needsRefresh) {
        void loadStats(false);
      }
    },
    [loadStats],
  );

  useEffect(() => {
    if (!token || !enabled) {
      return undefined;
    }

    void loadStats(true);

    const stopSync = startAdminSync(token, cursorRef.current, handleSync, (err) => {
      setError(err.message);
    });

    const statsTimer = setInterval(() => {
      void loadStats(false);
    }, ADMIN_STATS_POLL_MS);

    const onAppState = (state: AppStateStatus) => {
      if (state === 'active') {
        void loadStats(false);
        void pollAdminSync(token, cursorRef.current).then(handleSync).catch(() => undefined);
      }
    };
    const sub = AppState.addEventListener('change', onAppState);

    return () => {
      stopSync();
      clearInterval(statsTimer);
      sub.remove();
    };
  }, [token, enabled, loadStats, handleSync]);

  return { stats, loading, error, live, reload: () => loadStats(true) };
}
