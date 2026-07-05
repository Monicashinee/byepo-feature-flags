import type { Organization, CheckFlagResult } from './types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
}

async function request<T>(path: string, { method = 'GET', body }: RequestOptions = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Something went wrong');
  }
  return data as T;
}

export const api = {
  listOrgs: () => request<Organization[]>('/public/organizations'),

  checkFlag: (organizationId: string, featureKey: string) =>
    request<CheckFlagResult>('/public/check-flag', {
      method: 'POST',
      body: { organizationId, featureKey },
    }),
};
