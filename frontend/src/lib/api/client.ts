import { API_BASE_URL } from "@/shared/constants";
import type { PaginatedResponse, PaginationMeta } from "@/shared/types";

const API_KEY =
  process.env.NEXT_PUBLIC_API_KEY ?? "";

function buildQuery(
  params?: Record<string, string | number | boolean | undefined | null>,
): string {
  if (!params) return "";
  const entries = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== null && v !== "",
  );
  if (entries.length === 0) return "";
  return "?" + entries.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join("&");
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private getToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("slice-token");
  }

  private async request<T>(
    path: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...((options.headers as Record<string, string>) ?? {}),
    };

    if (API_KEY) {
      headers["X-API-Key"] = API_KEY;
    }

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers,
    });

    const text = await res.text();
    let json: Record<string, unknown>;
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error(`Invalid JSON from ${path}: ${res.status}`);
    }

    if (!res.ok) {
      throw new Error((json.error as string) ?? `Request failed: ${res.status}`);
    }

    return json.data as T;
  }

  async get<T>(path: string): Promise<T> {
    return this.request<T>(path);
  }

  async getRaw<T>(path: string): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (API_KEY) headers["X-API-Key"] = API_KEY;
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`${this.baseUrl}${path}`, { headers });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error ?? `Request failed: ${res.status}`);
    }
    return json as T;
  }

  async post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, {
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async put<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, {
      method: "PUT",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, {
      method: "PATCH",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  async postFormData<T>(path: string, formData: FormData): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {};
    if (API_KEY) headers["X-API-Key"] = API_KEY;
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`${this.baseUrl}${path}`, {
      method: "POST",
      headers,
      body: formData,
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error ?? `Request failed: ${res.status}`);
    }
    return json.data as T;
  }

  async delete<T>(path: string): Promise<T> {
    return this.request<T>(path, { method: "DELETE" });
  }

  async getPaginated<T>(
    path: string,
    params?: Record<string, string | number | boolean | undefined | null> | object,
  ): Promise<PaginatedResponse<T>> {
    const url = `${path}${buildQuery(params as Record<string, string | number | boolean | undefined | null>)}`;
    const token = this.getToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (API_KEY) headers["X-API-Key"] = API_KEY;
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`${this.baseUrl}${url}`, { headers });
    const json = await res.json();

    if (!res.ok) {
      throw new Error(json.error ?? `Request failed: ${res.status}`);
    }

    const data = (json.data ?? []) as T[];
    const pagination: PaginationMeta = json.pagination ?? {
      total: data.length,
      limit: 20,
      offset: 0,
      hasMore: false,
    };

    return { data, pagination };
  }
}

export const api = new ApiClient(API_BASE_URL);
