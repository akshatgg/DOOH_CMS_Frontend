// Central API types — mirror the markai-signage-api CMS contract.

export type Role = "superadmin" | "admin" | "user";

export interface User {
  id: string;
  username: string;
  role: Role;
  can_manage_api_keys: boolean;
  is_active?: boolean;
  created_at?: string | null;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface DashboardStats {
  screens_total: number;
  screens_online: number;
  bookings_active: number;
  plays_today: number;
}

export type ScreenStatus = "online" | "offline" | string;

export interface Screen {
  screen_id: string;
  name: string;
  location?: string | null;
  status: ScreenStatus;
  last_seen_at?: string | null;
  now_playing_media_id?: string | null;
  resolution?: string | null;
  model?: string | null;
  manufacturer?: string | null;
  android_version?: string | null;
  device_info?: Record<string, unknown> | null;
  registered_at?: string | null;
}

export interface ScreensResponse {
  screens: Screen[];
}

export interface ProofOfPlayItem {
  id: string;
  media_id: string;
  played_at: string;
  duration_seconds?: number | null;
  play_count?: number | null;
  created_at?: string | null;
}

export interface ProofOfPlayResponse {
  screen_id: string;
  plays: ProofOfPlayItem[];
}

export type MediaType = "image" | "video";

export interface Media {
  id: string;
  type: MediaType;
  file_url: string;
  duration_seconds?: number | null;
  checksum?: string | null;
  created_at?: string | null;
}

export type ScheduleType =
  | "continuous"
  | "hourly"
  | "specific_time"
  | "times_per_day"
  | "custom";

export type BookingStatus =
  | "active"
  | "paused"
  | "completed"
  | "cancelled"
  | string;

export interface BookingListItem {
  id: string;
  name: string;
  screen_id: string;
  screen_name?: string | null;
  media_id: string;
  media_url?: string | null;
  media_type?: string | null;
  schedule_type: ScheduleType;
  start_at: string;
  end_at: string;
  status: BookingStatus;
  target_plays_per_day?: number | null;
  created_at: string;
}

export interface BookingsResponse {
  bookings: BookingListItem[];
}

export interface Booking {
  id: string;
  name: string;
  screen_id: string;
  media_id: string;
  booked_by?: string | null;
  schedule_type: ScheduleType;
  start_at: string;
  end_at: string;
  daily_start_minute?: number | null;
  daily_end_minute?: number | null;
  days_of_week?: string | null;
  target_plays_per_day?: number | null;
  min_display_seconds?: number | null;
  status: BookingStatus;
  created_at: string;
  pushed?: boolean | null;
}

export interface BookingDetailResponse {
  booking: Booking;
  plays_today: number;
  target_plays_per_day?: number | null;
}

export interface CreateBookingPayload {
  name: string;
  screen_id: string;
  media_id: string;
  schedule_type: ScheduleType;
  start_at: string;
  end_at: string;
  daily_start_minute: number | null;
  daily_end_minute: number | null;
  days_of_week: string | null;
  target_plays_per_day: number | null;
  min_display_seconds: number | null;
}

export interface CreateMediaPayload {
  type: MediaType;
  file_url: string;
  duration_seconds?: number | null;
}

export interface CreateUserPayload {
  username: string;
  password: string;
  role: "admin" | "user";
  can_manage_api_keys?: boolean;
}

export interface UpdateUserPayload {
  is_active?: boolean;
  can_manage_api_keys?: boolean;
  password?: string;
}

export interface UsersResponse {
  users: User[];
}

export interface ApiKey {
  id: string;
  key_id: string;
  prefix: string;
  label: string;
  is_active: boolean;
  created_at: string;
  last_used_at?: string | null;
}

export interface ApiKeysResponse {
  api_keys: ApiKey[];
}

export interface CreateApiKeyResponse {
  id: string;
  key_id: string;
  secret: string;
  prefix: string;
  label: string;
}
