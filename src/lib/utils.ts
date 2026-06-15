// Small shared helpers.

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

// Convert a date (YYYY-MM-DD) + time (HH:MM) into an ISO 8601 string.
// If time is omitted, defaults to start-of-day.
export function dateTimeToISO(date: string, time?: string): string {
  const t = time && /^\d{1,2}:\d{2}$/.test(time) ? time : "00:00";
  // Construct a local Date then serialize to ISO (UTC). The backend treats
  // naive datetimes as UTC, and accepts tz-aware ISO too.
  const d = new Date(`${date}T${t}:00`);
  return d.toISOString();
}

// Convert "HH:MM" into minute-of-day (0..1439). Returns null on empty/invalid.
export function hhmmToMinute(value: string | undefined | null): number | null {
  if (!value || !/^\d{1,2}:\d{2}$/.test(value)) return null;
  const [hh, mm] = value.split(":").map(Number);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
}

// Convert minute-of-day back to "HH:MM" for display.
export function minuteToHHMM(minute: number | null | undefined): string {
  if (minute === null || minute === undefined) return "—";
  const hh = Math.floor(minute / 60)
    .toString()
    .padStart(2, "0");
  const mm = (minute % 60).toString().padStart(2, "0");
  return `${hh}:${mm}`;
}

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// days_of_week CSV ("0,1,2", Mon=0) -> readable label.
export function daysOfWeekLabel(csv: string | null | undefined): string {
  if (!csv) return "Every day";
  const parts = csv
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => n >= 0 && n <= 6);
  if (parts.length === 0 || parts.length === 7) return "Every day";
  return parts.map((d) => DAY_LABELS[d]).join(", ");
}

export const DAY_OPTIONS = [
  { value: 0, label: "Mon" },
  { value: 1, label: "Tue" },
  { value: 2, label: "Wed" },
  { value: 3, label: "Thu" },
  { value: 4, label: "Fri" },
  { value: 5, label: "Sat" },
  { value: 6, label: "Sun" },
];

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// Relative "last seen" — coarse but useful for screens.
export function timeAgo(value: string | null | undefined): string {
  if (!value) return "never";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  const diff = Date.now() - d.getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  return `${days}d ago`;
}

const SCHEDULE_LABELS: Record<string, string> = {
  continuous: "Continuous",
  hourly: "Hourly",
  specific_time: "Specific time",
  times_per_day: "N times / day",
  custom: "Custom",
};

export function scheduleTypeLabel(t: string): string {
  return SCHEDULE_LABELS[t] ?? t;
}
