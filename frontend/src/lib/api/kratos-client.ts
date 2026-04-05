import { API_BASE_URL } from "@/shared/constants";

/**
 * API client for Kratos BFF endpoints (/v1/*, /api/notary/*).
 * Uses cookie-based auth (Kratos session cookie) — no API key needed.
 */
class KratosApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    path: string,
    options: RequestInit = {},
  ): Promise<T> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...((options.headers as Record<string, string>) ?? {}),
    };

    const res = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers,
      credentials: "include", // Send cookies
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

    // Kratos BFF returns data directly (not wrapped in { data })
    return json.data !== undefined ? (json.data as T) : (json as T);
  }

  async get<T>(path: string): Promise<T> {
    return this.request<T>(path);
  }

  async post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, {
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    });
  }
}

export const kratosApi = new KratosApiClient(API_BASE_URL);
