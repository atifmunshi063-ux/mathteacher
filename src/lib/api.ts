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

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const base = getApiBaseUrl();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const apiPath = cleanEndpoint.startsWith('/api') ? cleanEndpoint : `/api${cleanEndpoint}`;
  const url = endpoint.startsWith('http') ? endpoint : `${base}${apiPath}`;

  const headers = new Headers(options.headers || {});

  const token = getStoredToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    // Handle 204 No Content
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
      
      // Dispatch global error event for 5xx errors or significant failures
      if (response.status >= 500) {
        window.dispatchEvent(new CustomEvent('global-error', { detail: message }));
      }
      
      throw new ApiError(message, response.status, data);
    }

    return data as T;
  } catch (error: any) {
    if (error instanceof ApiError) {
      throw error;
    }
    const msg = error?.message || 'Network request failed. Ensure the server is online.';
    console.warn(`[API] ${endpoint} failed (using offline store):`, msg);
    throw new ApiError(msg, 0);
  }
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
