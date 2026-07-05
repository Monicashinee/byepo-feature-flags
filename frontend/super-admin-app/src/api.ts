import type { Organization } from './types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string;
}

async function request<T>(path: string, { method = 'GET', body, token }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || 'Something went wrong');
  }
  return data as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ token: string }>('/superadmin/login', { method: 'POST', body: { email, password } }),

  listOrgs: (token: string) =>
    request<Organization[]>('/superadmin/organizations', { token }),

  createOrg: (name: string, token: string) =>
    request<Organization>('/superadmin/organizations', { method: 'POST', body: { name }, token }),
};
