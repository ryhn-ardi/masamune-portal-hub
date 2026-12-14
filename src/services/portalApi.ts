import type { PortalApp, PortalIdentity } from '../data/portalData';

export interface PortalSnapshot {
  identity: PortalIdentity;
  apps: PortalApp[];
}

export interface AdminAuthStatus {
  configured: boolean;
  managedByEnv: boolean;
  defaultUsername: string;
  authenticated: boolean;
  username: string | null;
}

export interface AdminLoginResponse {
  token: string;
  expiresAt: number;
  username: string;
  managedByEnv: boolean;
}

export class ApiError extends Error {
  status: number;
  retryAfterSeconds?: number;

  constructor(message: string, status: number, retryAfterSeconds?: number) {
    super(message);
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function getSafeExternalHref(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    // Fallback below
  }
  return '#';
}

export function getSafeMailtoHref(rawEmail: string): string {
  const cleaned = rawEmail.trim();
  const address = cleaned.startsWith('mailto:') ? cleaned.slice(7).trim() : cleaned;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
    return `mailto:${address}`;
  }
  return '#';
}

function extractErrorMessage(rawError: unknown): string | null {
  if (typeof rawError === 'string' && rawError.trim()) {
    return rawError.trim();
  }
  if (typeof rawError === 'object' && rawError !== null) {
    const obj = rawError as Record<string, unknown>;
    if (typeof obj.message === 'string' && obj.message.trim()) {
      return obj.message.trim();
    }
    if (typeof obj.error === 'string' && obj.error.trim()) {
      return obj.error.trim();
    }
  }
  return null;
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (res.status === 404 || res.status === 405 || res.ok) {
      throw new ApiError(
        'Backend API (/api) tidak aktif di hosting ini. Jika di-deploy statis di Vercel, server.ts tidak berjalan otomatis.',
        res.status || 404
      );
    }
    throw new ApiError('Respon server tidak valid.', res.status || 500);
  }

  const payload = (await res.json().catch(() => ({}))) as {
    error?: unknown;
    message?: unknown;
    retryAfterSeconds?: number;
  };
  if (!res.ok) {
    if (res.status === 404 || res.status === 405) {
      throw new ApiError(
        'Backend API (/api) tidak ditemukan di hosting statis ini (Vercel tidak menjalankan server.ts).',
        res.status
      );
    }
    const message =
      extractErrorMessage(payload.error) ||
      extractErrorMessage(payload.message) ||
      'Terjadi kesalahan pada server.';
    throw new ApiError(message, res.status, payload.retryAfterSeconds);
  }
  return payload as T;
}

export async function fetchPortalData(): Promise<PortalSnapshot> {
  const res = await fetch('/api/portal', {
    headers: { Accept: 'application/json' },
  });
  return parseJsonResponse<PortalSnapshot>(res);
}

export async function fetchAdminStatus(token: string | null): Promise<AdminAuthStatus> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch('/api/admin/status', { headers });
  return parseJsonResponse<AdminAuthStatus>(res);
}

export async function bootstrapAdminAccount(
  username: string,
  password: string
): Promise<AdminLoginResponse> {
  const res = await fetch('/api/admin/bootstrap', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return parseJsonResponse<AdminLoginResponse>(res);
}

export async function loginAdminAccount(
  username: string,
  password: string
): Promise<AdminLoginResponse> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return parseJsonResponse<AdminLoginResponse>(res);
}

export async function logoutAdminAccount(token: string): Promise<void> {
  await fetch('/api/admin/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => undefined);
}

export async function changeAdminPassword(
  token: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const res = await fetch('/api/admin/password', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  await parseJsonResponse<{ ok: boolean }>(res);
}

export async function createPortalApp(
  token: string,
  input: Omit<PortalApp, 'id'>
): Promise<{ app: PortalApp; apps: PortalApp[] }> {
  const res = await fetch('/api/admin/apps', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });
  return parseJsonResponse<{ app: PortalApp; apps: PortalApp[] }>(res);
}

export async function updatePortalApp(
  token: string,
  id: string,
  input: Omit<PortalApp, 'id'>
): Promise<{ app: PortalApp; apps: PortalApp[] }> {
  const res = await fetch(`/api/admin/apps/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });
  return parseJsonResponse<{ app: PortalApp; apps: PortalApp[] }>(res);
}

export async function deletePortalApp(
  token: string,
  id: string
): Promise<{ apps: PortalApp[] }> {
  const res = await fetch(`/api/admin/apps/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return parseJsonResponse<{ apps: PortalApp[] }>(res);
}

export async function updatePortalIdentity(
  token: string,
  identity: PortalIdentity
): Promise<{ identity: PortalIdentity }> {
  const res = await fetch('/api/admin/identity', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(identity),
  });
  return parseJsonResponse<{ identity: PortalIdentity }>(res);
}
