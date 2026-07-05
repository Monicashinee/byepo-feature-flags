import type { Organization, FeatureFlag } from './types';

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
  listPublicOrgs: () => request<Organization[]>('/public/organizations'),

  signup: (email: string, password: string, organizationId: string) =>
    request<{ id: string; email: string }>('/orgadmin/signup', {
      method: 'POST',
      body: { email, password, organizationId },
    }),

  login: (email: string, password: string) =>
    request<{ token: string }>('/orgadmin/login', { method: 'POST', body: { email, password } }),

  listFlags: (token: string) => request<FeatureFlag[]>('/orgadmin/flags', { token }),

  createFlag: (key: string, enabled: boolean, token: string) =>
    request<FeatureFlag>('/orgadmin/flags', { method: 'POST', body: { key, enabled }, token }),

  updateFlag: (id: string, updates: Partial<Pick<FeatureFlag, 'key' | 'enabled'>>, token: string) =>
    request<FeatureFlag>(`/orgadmin/flags/${id}`, { method: 'PUT', body: updates, token }),

  deleteFlag: (id: string, token: string) =>
    request<{ message: string }>(`/orgadmin/flags/${id}`, { method: 'DELETE', token }),
};
