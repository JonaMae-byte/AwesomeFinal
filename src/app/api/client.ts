import { API_BASE_URL, apiReachabilityHint } from '../../config/api';
import { parseJsonBody } from './http';

const JSON_HEADERS = {
  Accept: 'application/json',
  'Content-Type': 'application/json',
};

export function getApiErrorMessage(
  data: Record<string, unknown>,
  status: number,
  fallback = 'Request failed',
): string {
  if (typeof data.message === 'string' && data.message) {
    return data.message;
  }
  if (typeof data.error === 'string' && data.error) {
    return data.error;
  }
  if (typeof data.detail === 'string' && data.detail) {
    return data.detail;
  }
  if (Array.isArray(data.errors) && data.errors.length > 0) {
    return data.errors.map(String).join(', ');
  }
  if (status === 401) {
    return 'Session expired. Please log in again.';
  }
  if (status === 403) {
    return 'Access denied.';
  }
  return fallback;
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: string;
    token?: string;
    body?: unknown;
    fallbackError?: string;
  } = {},
): Promise<T> {
  const url = `${API_BASE_URL.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
  const headers: Record<string, string> = { ...JSON_HEADERS };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new Error(apiReachabilityHint());
  }

  const text = await response.text();
  const data = parseJsonBody(text, response.status);

  if (response.ok && data.success !== false) {
    return data as T;
  }

  throw new Error(getApiErrorMessage(data, response.status, options.fallbackError ?? 'Request failed'));
}
