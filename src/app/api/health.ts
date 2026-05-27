import { API_BASE_URL, IS_RAILWAY_API, apiReachabilityHint } from '../../config/api';

const HEALTH_TIMEOUT_MS = 8000;

export async function pingApiHealth(): Promise<string | null> {
  const url = `${API_BASE_URL.replace(/\/$/, '')}/health`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (response.ok) {
      return null;
    }
    return `Server returned HTTP ${response.status}. Check Symfony is running.`;
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') {
      return IS_RAILWAY_API
        ? `Cannot reach API at ${url}. Check internet and Railway deployment.`
        : `Cannot reach API at ${url}. Start local Symfony (docker compose up).`;
    }
    return apiReachabilityHint();
  } finally {
    clearTimeout(timer);
  }
}
