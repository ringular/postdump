// ============================================================
// Base API Client
// Centralised fetch wrapper with Supabase JWT auth + error handling.
// ============================================================

import { config } from '@/config/env';
import { getSupabase } from '@/lib/supabase';

const API_BASE = config.apiUrl; // e.g. http://192.168.1.x:3001/api/v1

export class ApiError extends Error {
  constructor(
    public status: number,
    public data: any,
    message: string,
  ) {
    super(message);
  }
}

async function parseBody(res: Response) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return { error: text };
  }
}

async function authHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const supabase = getSupabase();
  if (supabase) {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }
  }
  return headers;
}

// Legacy helper — sends userId in body when Supabase is not configured
async function defaultHeaders(): Promise<Record<string, string>> {
  return authHeaders();
}

export async function get<T = any>(path: string, params?: Record<string, string>): Promise<T> {
  const url = new URL(API_BASE + path);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null) url.searchParams.set(k, v);
    });
  }
  const headers = await defaultHeaders();
  const res = await fetch(url.toString(), { headers });
  const data = await parseBody(res);
  if (!res.ok) throw new ApiError(res.status, data, data.error || `GET ${path} failed`);
  return data as T;
}

export async function post<T = any>(path: string, body?: any): Promise<T> {
  const headers = await defaultHeaders();
  const res = await fetch(API_BASE + path, {
    method: 'POST',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await parseBody(res);
  if (!res.ok) throw new ApiError(res.status, data, data.error || `POST ${path} failed`);
  return data as T;
}

export async function patch<T = any>(path: string, body?: any): Promise<T> {
  const headers = await defaultHeaders();
  const res = await fetch(API_BASE + path, {
    method: 'PATCH',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await parseBody(res);
  if (!res.ok) throw new ApiError(res.status, data, data.error || `PATCH ${path} failed`);
  return data as T;
}

export async function put<T = any>(path: string, body?: any): Promise<T> {
  const headers = await defaultHeaders();
  const res = await fetch(API_BASE + path, {
    method: 'PUT',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await parseBody(res);
  if (!res.ok) throw new ApiError(res.status, data, data.error || `PUT ${path} failed`);
  return data as T;
}

export async function del<T = any>(path: string): Promise<T> {
  const headers = await defaultHeaders();
  const res = await fetch(API_BASE + path, {
    method: 'DELETE',
    headers,
  });
  const data = await parseBody(res);
  if (!res.ok) throw new ApiError(res.status, data, data.error || `DELETE ${path} failed`);
  return data as T;
}

/**
 * Upload a file via multipart/form-data (no JSON content-type).
 * Returns the parsed JSON response.
 */
export async function uploadFile<T = any>(path: string, field: string, file: { uri: string; name: string; type: string }): Promise<T> {
  const formData = new FormData();
  formData.append(field, {
    uri: file.uri,
    name: file.name,
    type: file.type,
  } as any);

  // Use auth header manually (no Content-Type — fetch sets multipart boundary)
  const supabase = getSupabase();
  const headers: Record<string, string> = {};
  if (supabase) {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }
  }

  const res = await fetch(API_BASE + path, {
    method: 'POST',
    body: formData,
    headers,
  });
  const data = await parseBody(res);
  if (!res.ok) throw new ApiError(res.status, data, data.error || `UPLOAD ${path} failed`);
  return data as T;
}
