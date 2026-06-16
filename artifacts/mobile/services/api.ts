import { customFetch } from "@workspace/api-client-react";

const BASE = "/api";

export function get<T>(path: string): Promise<T> {
  return customFetch<T>(`${BASE}${path}`);
}

export function post<T>(path: string, body?: unknown): Promise<T> {
  return customFetch<T>(`${BASE}${path}`, {
    method: "POST",
    body: body != null ? JSON.stringify(body) : undefined,
  });
}

export function put<T>(path: string, body?: unknown): Promise<T> {
  return customFetch<T>(`${BASE}${path}`, {
    method: "PUT",
    body: body != null ? JSON.stringify(body) : undefined,
  });
}

export function patch<T>(path: string, body?: unknown): Promise<T> {
  return customFetch<T>(`${BASE}${path}`, {
    method: "PATCH",
    body: body != null ? JSON.stringify(body) : undefined,
  });
}

export function del<T>(path: string): Promise<T> {
  return customFetch<T>(`${BASE}${path}`, { method: "DELETE" });
}
