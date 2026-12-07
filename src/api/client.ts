import { env } from '@/config/env';
import { logger } from '@/lib/logger';
import { getAuthToken } from '@/features/auth/tokenStore';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
};

export async function buildHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  const token = await getAuthToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export function apiUrl(path: string): string {
  return `${env.apiUrl.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Plain JSON request. Streaming lives in api/stream.ts, which needs expo/fetch. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal, timeoutMs = 20_000 } = options;

  if (env.mockMode) {
    throw new ApiError('No API configured (mock mode)');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  signal?.addEventListener('abort', () => controller.abort(), { once: true });

  try {
    const response = await fetch(apiUrl(path), {
      method,
      headers: await buildHeaders(),
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new ApiError(`${method} ${path} failed`, response.status);
    }
    return (await response.json()) as T;
  } catch (error) {
    logger.warn('request failed', path, error);
    throw error instanceof ApiError ? error : new ApiError(String(error));
  } finally {
    clearTimeout(timer);
  }
}
