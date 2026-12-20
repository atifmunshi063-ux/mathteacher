/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Dynamically determine API base URL
export const getApiBaseUrl = (): string => {
  if (typeof window === 'undefined') return '';
  // Check for explicit custom environment variable override
  const envUrl = (import.meta as any).env?.VITE_API_URL;
  if (envUrl) {
    return envUrl.replace(/\/api\/?$/, '').replace(/\/$/, '');
  }
  // In development environments (localhost / 127.0.0.1 on ANY port, e.g. 3000, 5173, 3002)
  // Backend Express server runs on port 3001
  const hostname = window.location.hostname;
  const port = window.location.port;
  if ((hostname === 'localhost' || hostname === '127.0.0.1') && port && port !== '3001') {
    return `http://${hostname}:3001`;
  }
  return '';
};

export const getStoredToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return (
    localStorage.getItem('mathteacher_auth_token') ||
    localStorage.getItem('auth_token') ||
    null
  );
};

export const hasStoredToken = (): boolean => Boolean(getStoredToken());

export class ApiError extends Error {
  status: number;
  data: any;

  constructor(message: string, status: number, data?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

// ─── Request Deduplication, TTL Cache & Exam-Mode Guard ───────
const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes for static/semi-static reference data
const CACHEABLE_PATH_PREFIXES = ['/api/batches', '/api/classes', '/api/schedules', '/api/syllabus'];

interface CacheEntry {
  data: any;
  expiresAtMs: number;
  scope: string;
}

const getCache = new Map<string, CacheEntry>();
const inFlightGets = new Map<string, Promise<any>>();
let cacheEpoch = 0;
let examModeActive = false;

function getAuthScope(): string {
  const token = getStoredToken();
  if (!token) return 'anon';
  // Use last 16 chars as lightweight scope key (never store full token)
  return token.slice(-16);
}

function isCacheableGet(apiPath: string): boolean {
  return CACHEABLE_PATH_PREFIXES.some((prefix) => apiPath === prefix || apiPath.startsWith(`${prefix}?`));
}

export function clearApiCache(pathPrefix?: string): void {
  if (!pathPrefix) {
    cacheEpoch += 1;
    getCache.clear();
    inFlightGets.clear();
    return;
  }
  for (const key of Array.from(getCache.keys())) {
    if (key.includes(pathPrefix)) getCache.delete(key);
  }
}

export function setExamModeActive(active: boolean): void {
  examModeActive = Boolean(active);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('mec-exam-mode-change', { detail: { active: examModeActive } }));
  }
}

export function isExamModeActive(): boolean {
  return examModeActive;
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const base = getApiBaseUrl();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const apiPath = cleanEndpoint.startsWith('/api') ? cleanEndpoint : `/api${cleanEndpoint}`;
  const url = endpoint.startsWith('http') ? endpoint : `${base}${apiPath}`;
  const method = (options.method || 'GET').toUpperCase();
  const scope = getAuthScope();
  const cacheKey = `${scope}:${url}`;
  const requestEpoch = cacheEpoch;

  // Serve cached static/reference GET responses within TTL
  if (method === 'GET' && isCacheableGet(apiPath)) {
    const cached = getCache.get(cacheKey);
    if (cached && cached.scope === scope && cached.expiresAtMs > Date.now()) {
      return cached.data as T;
    }
  }

  // Deduplicate identical simultaneous GET requests
  if (method === 'GET') {
    const existing = inFlightGets.get(cacheKey);
    if (existing) {
      return existing as Promise<T>;
    }
  }

  // Invalidate matching reference cache on mutations
  if (method !== 'GET') {
    const baseSegment = apiPath.split('/').slice(0, 3).join('/');
    clearApiCache(baseSegment);
  }

  const headers = new Headers(options.headers || {});

  const token = getStoredToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const exec = (async (): Promise<T> => {
    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (response.status === 204) {
        return {} as T;
      }

      const contentType = response.headers.get('content-type');
      let data: any = null;
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const text = await response.text();
        try {
          data = JSON.parse(text);
        } catch {
          data = text;
        }
      }

      if (!response.ok) {
        const message =
          (data && typeof data === 'object' && (data.error || data.message)) ||
          `Request failed with status ${response.status}`;

        if (response.status >= 500) {
          window.dispatchEvent(new CustomEvent('global-error', { detail: message }));
        }

        throw new ApiError(message, response.status, data);
      }

      // Only populate cache if no logout/account-switch cleared the cache while request was in flight
      if (method === 'GET' && isCacheableGet(apiPath) && requestEpoch === cacheEpoch && scope === getAuthScope()) {
        getCache.set(cacheKey, {
          data,
          expiresAtMs: Date.now() + DEFAULT_CACHE_TTL_MS,
          scope,
        });
      }

      return data as T;
    } catch (error: any) {
      if (error instanceof ApiError) {
        throw error;
      }
      const msg = error?.message || 'Network request failed. Ensure the server is online.';
      console.warn(`[API] ${endpoint} failed (using offline store):`, msg);
      throw new ApiError(msg, 0);
    } finally {
      if (method === 'GET') {
        inFlightGets.delete(cacheKey);
      }
    }
  })();

  if (method === 'GET') {
    inFlightGets.set(cacheKey, exec);
  }

  return exec;
}

export const api = {
  get<T>(url: string, headers?: HeadersInit): Promise<T> {
    return request<T>(url, { method: 'GET', headers });
  },

  post<T>(url: string, body?: any, headers?: HeadersInit): Promise<T> {
    return request<T>(url, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body),
      headers,
    });
  },

  put<T>(url: string, body?: any, headers?: HeadersInit): Promise<T> {
    return request<T>(url, {
      method: 'PUT',
      body: body instanceof FormData ? body : JSON.stringify(body),
      headers,
    });
  },

  delete<T>(url: string, headers?: HeadersInit): Promise<T> {
    return request<T>(url, { method: 'DELETE', headers });
  },
};
