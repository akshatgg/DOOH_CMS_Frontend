// Typed API client for the markai-signage-api CMS endpoints.
// Injects the Bearer token, parses JSON, and on a 401 clears auth and
// redirects to /login.

import { clearAuth, getToken } from "./auth-store";
import type {
  ApiKeysResponse,
  Booking,
  BookingDetailResponse,
  BookingsResponse,
  CreateApiKeyResponse,
  CreateBookingPayload,
  CreateMediaPayload,
  CreateUserPayload,
  DashboardStats,
  LoginResponse,
  Media,
  ProofOfPlayResponse,
  ScreensResponse,
  UpdateUserPayload,
  User,
  UsersResponse,
} from "./types";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ||
  "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  // Skip the redirect-on-401 behaviour (used by the login call itself).
  skipAuthRedirect?: boolean;
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, skipAuthRedirect } = opts;
  const token = getToken();

  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      `Cannot reach the backend at ${API_BASE_URL}. Is markai-signage-api running on :8000?`,
      0,
    );
  }

  if (res.status === 401 && !skipAuthRedirect) {
    clearAuth();
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
    throw new ApiError("Session expired. Please log in again.", 401);
  }

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (typeof data?.detail === "string") detail = data.detail;
      else if (Array.isArray(data?.detail) && data.detail[0]?.msg)
        detail = data.detail[0].msg;
    } catch {
      /* keep default */
    }
    throw new ApiError(detail, res.status);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Multipart upload (FormData) — do NOT set Content-Type (browser sets the boundary). */
async function uploadRequest<T>(
  path: string,
  file: File,
  durationSeconds?: number | null,
): Promise<T> {
  const token = getToken();
  const form = new FormData();
  form.append("file", file);
  if (durationSeconds != null && !Number.isNaN(durationSeconds)) {
    form.append("duration_seconds", String(durationSeconds));
  }

  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/api${path}`, {
      method: "POST",
      headers,
      body: form,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      `Cannot reach the backend at ${API_BASE_URL}. Is markai-signage-api running on :8000?`,
      0,
    );
  }

  if (res.status === 401) {
    clearAuth();
    if (typeof window !== "undefined") window.location.href = "/login";
    throw new ApiError("Session expired. Please log in again.", 401);
  }
  if (!res.ok) {
    let detail = `Upload failed (${res.status})`;
    try {
      const data = await res.json();
      if (typeof data?.detail === "string") detail = data.detail;
    } catch {
      /* keep default */
    }
    throw new ApiError(detail, res.status);
  }
  return (await res.json()) as T;
}

export const api = {
  // ---- Auth ----
  login: (username: string, password: string) =>
    request<LoginResponse>("/cms/auth/login", {
      method: "POST",
      body: { username, password },
      skipAuthRedirect: true,
    }),
  me: () => request<User>("/cms/auth/me"),

  // ---- Dashboard ----
  dashboardStats: () => request<DashboardStats>("/cms/dashboard/stats"),

  // ---- Screens ----
  screens: () => request<ScreensResponse>("/cms/screens"),
  proofOfPlay: (screenId: string) =>
    request<ProofOfPlayResponse>(
      `/cms/screens/${encodeURIComponent(screenId)}/proof-of-play`,
    ),

  // ---- Content / media ----
  // Backend wraps the list as {content: [...]} (like screens/bookings/users).
  content: async (): Promise<Media[]> => {
    const r = await request<{ content: Media[] }>("/cms/content");
    return r.content ?? [];
  },
  createMedia: (payload: CreateMediaPayload) =>
    request<Media>("/cms/content", { method: "POST", body: payload }),
  // Upload a file directly to Cloudinary (multipart). Type auto-detected by the
  // backend; duration optional (images default, videos use real length).
  uploadMedia: (file: File, durationSeconds?: number | null) =>
    uploadRequest<Media>("/cms/content/upload", file, durationSeconds),

  // ---- Bookings ----
  bookings: () => request<BookingsResponse>("/cms/bookings"),
  booking: (id: string) =>
    request<BookingDetailResponse>(`/cms/bookings/${encodeURIComponent(id)}`),
  createBooking: (payload: CreateBookingPayload) =>
    request<Booking>("/cms/bookings", { method: "POST", body: payload }),
  updateBookingStatus: (id: string, status: string) =>
    request<Booking>(`/cms/bookings/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: { status },
    }),

  // ---- Users ----
  users: () => request<UsersResponse>("/cms/users"),
  createUser: (payload: CreateUserPayload) =>
    request<User>("/cms/users", { method: "POST", body: payload }),
  updateUser: (id: string, payload: UpdateUserPayload) =>
    request<User>(`/cms/users/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: payload,
    }),
  deleteUser: (id: string) =>
    request<void>(`/cms/users/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),

  // ---- API keys ----
  apiKeys: () => request<ApiKeysResponse>("/cms/api-keys"),
  createApiKey: (label: string) =>
    request<CreateApiKeyResponse>("/cms/api-keys", {
      method: "POST",
      body: { label },
    }),
  deleteApiKey: (id: string) =>
    request<void>(`/cms/api-keys/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
};
