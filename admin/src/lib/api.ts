const NEXT_PUBLIC_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;

  const localToken = localStorage.getItem('token');
  if (localToken) return localToken;

  const match = document.cookie.match(/(?:^|;\s*)token=([^;]+)/);
  if (match) return decodeURIComponent(match[1]);

  return null;
}

export function setAuthSession(token: string) {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem('token', token);
  } catch {}

  const isSecure = window.location.protocol === 'https:';
  document.cookie = `token=${encodeURIComponent(token)}; path=/; max-age=604800; SameSite=Lax${isSecure ? '; Secure' : ''}`;

  // Non-blocking background sync with internal Next.js session route
  fetch('/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
    keepalive: true,
  }).catch(() => {});
}

export function clearAuthSession(): Promise<void> {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      sessionStorage.removeItem('cached_owner_pgs');
      sessionStorage.removeItem('cached_active_students_count');
    } catch {}
    document.cookie = 'token=; path=/; max-age=0; SameSite=Lax';
  }

  // Return cleanup promise so logout can await cookie deletion before redirect.
  return Promise.allSettled([
    fetch('/api/auth/session', { method: 'DELETE' }),
    fetch('/api/auth/logout', { method: 'POST' }),
  ]).then(() => {});
}

export async function fetchApi(endpoint: string, options: RequestInit = {}) {
  const token = getAuthToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${NEXT_PUBLIC_API_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include',
  });
  
  if (!res.ok) {
    let errorMessage = 'API request failed';
    try {
      const errorData = await res.json();
      if (errorData.message) {
        errorMessage = Array.isArray(errorData.message)
          ? errorData.message.join(', ')
          : errorData.message;
      }
    } catch {}
    
    const error = Object.assign(new Error(errorMessage), { status: res.status });
    throw error;
  }
  
  if (res.status === 204) return null;
  
  try {
    return await res.json();
  } catch {
    return null;
  }
}
