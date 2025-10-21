export const API_BASE = (import.meta as any).env?.VITE_API_URL || 'http://localhost:5000';

// Minimal fetch wrapper with credentials and JSON handling
export async function apiFetch<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (res.status === 401) {
    // Only try refresh if we're not already on a refresh endpoint
    if (!path.includes('/refresh')) {
      const refreshOk = await tryRefresh();
      if (refreshOk) {
        const retry = await fetch(`${API_BASE}${path}`, {
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {}),
          },
          ...options,
        });
        if (!retry.ok) throw await toApiError(retry);
        return (await retry.json()) as T;
      }
    }
    // If refresh fails, throw auth error
    throw new Error('Authentication required');
  }

  if (!res.ok) throw await toApiError(res);
  return (await res.json()) as T;
}

async function tryRefresh(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });
    return res.ok;
  } catch (error) {
    // Silently handle refresh token errors
    console.debug('Token refresh failed:', error);
    return false;
  }
}

async function toApiError(res: Response) {
  let message = `Request failed (${res.status})`;
  try {
    const data = await res.json();
    message = data?.message || message;
    return new Error(message);
  } catch {
    return new Error(message);
  }
}
